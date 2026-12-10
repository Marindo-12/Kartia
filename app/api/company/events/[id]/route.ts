import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validatePrizePool } from "@/lib/companyPrizePool";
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
  const { id } = await params;
  if (actor.role !== "COMPANY" && actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    const event = await prisma.companyEvent.findFirst({
      where: { id, ...(actor.role === "ADMIN" ? {} : { company: { createdById: actor.id } }) },
    });
    if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });

    if (body.status === "CANCELLED") {
      if (!["DRAFT", "PUBLISHED"].includes(event.status)) {
        return NextResponse.json({ error: "Only draft or published events can be cancelled" }, { status: 409 });
      }
      const cancelled = await prisma.$transaction(async (tx) => {
        const changed = await tx.companyEvent.updateMany({ where: { id, status: event.status }, data: { status: "CANCELLED" } });
        if (!changed.count) return null;
        await tx.auditLog.create({ data: {
          actorId: actor.id, action: "UPDATE", entityType: "CompanyEvent", entityId: id,
          oldValues: { status: event.status }, newValues: { status: "CANCELLED" },
          reason: "Company cancelled event",
        } });
        return tx.companyEvent.findUniqueOrThrow({ where: { id } });
      }, { isolationLevel: "Serializable" });
      if (!cancelled) return NextResponse.json({ error: "Event state changed; reload and try again" }, { status: 409 });
      return NextResponse.json({ event: cancelled });
    }

    if (event.status !== "DRAFT") return NextResponse.json({ error: "Only draft events can be published" }, { status: 409 });
    if (body.status !== "PUBLISHED") return NextResponse.json({ error: "Status must be PUBLISHED or CANCELLED" }, { status: 400 });
    if (event.endDate <= new Date()) return NextResponse.json({ error: "Past events cannot be published" }, { status: 400 });
    const prizePool = validatePrizePool(event.prizePool);
    if (!prizePool) return NextResponse.json({ error: "Add valid prize tiers before publishing" }, { status: 400 });
    const published = await prisma.companyEvent.updateMany({ where: { id, status: "DRAFT", endDate: { gt: new Date() } }, data: { status: "PUBLISHED" } });
    if (!published.count) return NextResponse.json({ error: "Event state changed; reload and try again" }, { status: 409 });
    return NextResponse.json({ event: await prisma.companyEvent.findUniqueOrThrow({ where: { id } }) });
  } catch {
    return NextResponse.json({ error: "Failed to update event" }, { status: 500 });
  }
}
