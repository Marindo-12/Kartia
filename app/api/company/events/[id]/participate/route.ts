import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Only students can register" }, { status: 403 });
  const { id } = await params;

  try {
    const registration = await prisma.$transaction(async (tx) => {
      const event = await tx.companyEvent.findUnique({ where: { id } });
      if (!event || event.status !== "PUBLISHED" || event.endDate < new Date()) throw new Error("Event is not accepting registrations");
      const student = await tx.user.findUnique({ where: { id: actor.id }, select: { schoolLevel: true } });
      if (!student) throw new Error("Student account not found");
      if (event.targetAudience === "UNIVERSITY" && student.schoolLevel !== "UNIVERSITY") throw new Error("This event is limited to university students");
      if (event.targetAudience === "HIGH_SCHOOL" && !["HIGH", "MIDDLE"].includes(student.schoolLevel ?? "")) throw new Error("This event is limited to middle and high school students");
      const existing = await tx.eventParticipation.findUnique({ where: { eventId_userId: { eventId: id, userId: actor.id } } });
      if (existing) return existing;
      if (event.maxParticipants !== null) {
        const count = await tx.eventParticipation.count({ where: { eventId: id } });
        if (count >= event.maxParticipants) throw new Error("Event is full");
      }
      return tx.eventParticipation.create({ data: { eventId: id, userId: actor.id, status: "REGISTERED" } });
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ registration }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to register";
    return NextResponse.json({ error: message }, { status: message === "Student account not found" ? 404 : 400 });
  }
}
