import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "COMPANY") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const companyIds = await prisma.company.findMany({ where: { createdById: actor.id, isActive: true }, select: { id: true } });
    if (!companyIds.length) return NextResponse.json({ talent: [] });
    const adultCutoff = new Date();
    adultCutoff.setFullYear(adultCutoff.getFullYear() - 18);
    const students = await prisma.user.findMany({
      where: {
        role: "STUDENT",
        companyProfileConsent: true,
        OR: [
          { birthDate: { lte: adultCutoff } },
          { parentId: { not: null }, parentCompanyProfileConsent: true },
        ],
      },
      select: {
        id: true, name: true, schoolLevel: true, meritScore: true, level: true,
        companyProfileConsentAt: true,
        certificates: {
          where: { verified: true },
          select: { id: true, title: true, issuedBy: true, createdAt: true },
          orderBy: { createdAt: "desc" }, take: 10,
        },
      },
      orderBy: [{ meritScore: "desc" }, { name: "asc" }],
      take: 100,
    });
    return NextResponse.json({ talent: students });
  } catch {
    return NextResponse.json({ error: "Failed to load opted-in profiles" }, { status: 500 });
  }
}
