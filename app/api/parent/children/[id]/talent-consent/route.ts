import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    if (typeof body.approved !== "boolean") return NextResponse.json({ error: "approved must be true or false" }, { status: 400 });
    const result = await prisma.$transaction(async (tx) => {
      const child = await tx.user.findFirst({ where: { id, parentId: actor.id, role: "STUDENT" }, select: { id: true, parentCompanyProfileConsent: true } });
      if (!child) throw new Error("Linked child not found");
      const updated = await tx.user.update({
        where: { id },
        data: { parentCompanyProfileConsent: body.approved, parentCompanyProfileConsentAt: body.approved ? new Date() : null },
        select: { parentCompanyProfileConsent: true, parentCompanyProfileConsentAt: true },
      });
      if (child.parentCompanyProfileConsent !== body.approved) {
        await tx.auditLog.create({ data: {
          actorId: actor.id, action: "UPDATE", entityType: "User", entityId: id,
          oldValues: { parentCompanyProfileConsent: child.parentCompanyProfileConsent },
          newValues: { parentCompanyProfileConsent: updated.parentCompanyProfileConsent },
          reason: "Parent updated child company profile sharing approval",
        } });
      }
      return updated;
    });
    return NextResponse.json({ consent: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update parental approval";
    return NextResponse.json({ error: message }, { status: message === "Linked child not found" ? 404 : 500 });
  }
}
