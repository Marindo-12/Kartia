import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    if (typeof body.enabled !== "boolean") return NextResponse.json({ error: "enabled must be true or false" }, { status: 400 });
    const result = await prisma.$transaction(async (tx) => {
      const student = await tx.user.findUniqueOrThrow({ where: { id: actor.id }, select: { companyProfileConsent: true } });
      const changed = await tx.user.update({
        where: { id: actor.id },
        data: { companyProfileConsent: body.enabled, companyProfileConsentAt: body.enabled ? new Date() : null },
        select: { companyProfileConsent: true, companyProfileConsentAt: true },
      });
      if (student.companyProfileConsent !== body.enabled) {
        await tx.auditLog.create({ data: {
          actorId: actor.id, action: "UPDATE", entityType: "User", entityId: actor.id,
          oldValues: { companyProfileConsent: student.companyProfileConsent },
          newValues: { companyProfileConsent: changed.companyProfileConsent },
          reason: "Student updated company profile sharing preference",
        } });
      }
      return changed;
    });
    return NextResponse.json({ consent: result });
  } catch {
    return NextResponse.json({ error: "Could not update sharing consent" }, { status: 500 });
  }
}
