import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "COMPANY" && actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    if (typeof body.isActive !== "boolean") return NextResponse.json({ error: "isActive must be true or false" }, { status: 400 });
    const where = { id, ...(actor.role === "ADMIN" ? {} : { company: { createdById: actor.id } }) };
    const offer = await prisma.jobOffer.findFirst({ where, select: { id: true } });
    if (!offer) return NextResponse.json({ error: "Job offer not found" }, { status: 404 });
    const updated = await prisma.jobOffer.update({ where: { id }, data: { isActive: body.isActive } });
    return NextResponse.json({ offer: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update job offer" }, { status: 500 });
  }
}
