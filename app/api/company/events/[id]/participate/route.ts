import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isEventAudienceEligible } from "@/lib/eventAudience";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Only students can register" }, { status: 403 });
  const { id } = await params;

  try {
    const registration = await prisma.$transaction(async (tx) => {
      const event = await tx.companyEvent.findUnique({ where: { id } });
      if (!event || event.status !== "PUBLISHED" || event.endDate < new Date()) throw new Error("Event is not accepting registrations");
      const student = await tx.user.findUnique({ where: { id: actor.id }, select: { schoolLevel: true } });
      if (!student) throw new Error("Student account not found");
      if (!isEventAudienceEligible(event.targetAudience, student.schoolLevel)) {
        if (event.targetAudience === "UNIVERSITY") throw new Error("This event is limited to university students");
        if (event.targetAudience === "HIGH_SCHOOL") throw new Error("This event is limited to middle and high school students");
        throw new Error("This event is not available for your school level");
      }
      const existing = await tx.eventParticipation.findUnique({ where: { eventId_userId: { eventId: id, userId: actor.id } } });
      if (existing) return existing;
      const count = await tx.eventParticipation.count({ where: { eventId: id } });
      const capacity = Math.min(event.maxParticipants ?? 500, 500);
      if (count >= capacity) throw new Error("Event is full");
      return tx.eventParticipation.create({ data: { eventId: id, userId: actor.id, status: "REGISTERED" } });
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ registration }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to register";
    return NextResponse.json({ error: message }, { status: message === "Student account not found" ? 404 : 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Only students can withdraw" }, { status: 403 });
  const { id } = await params;

  try {
    const withdrawn = await prisma.$transaction(async (tx) => {
      const event = await tx.companyEvent.findUnique({ where: { id }, select: { status: true, startDate: true } });
      if (!event || event.status !== "PUBLISHED" || event.startDate <= new Date()) throw new Error("Event registration can no longer be withdrawn");
      const participation = await tx.eventParticipation.findUnique({
        where: { eventId_userId: { eventId: id, userId: actor.id } },
        select: { id: true, status: true },
      });
      if (!participation || !["REGISTERED", "SUBMITTED"].includes(participation.status)) throw new Error("Active registration not found");
      const removed = await tx.eventParticipation.deleteMany({
        where: { id: participation.id, eventId: id, userId: actor.id, status: { in: ["REGISTERED", "SUBMITTED"] } },
      });
      if (!removed.count) throw new Error("Registration state changed; reload and try again");
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "DELETE", entityType: "EventParticipation", entityId: participation.id,
        oldValues: { eventId: id, status: participation.status },
        reason: "Student withdrew before event start",
      } });
      return true;
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ withdrawn });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not withdraw registration";
    return NextResponse.json({ error: message }, { status: message === "Active registration not found" ? 404 : 409 });
  }
}
