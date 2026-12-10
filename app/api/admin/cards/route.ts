import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const designs = ["a", "b", "c"];

export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const cards = await prisma.card.findMany({ include: { user: true }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ cards });
  } catch {
    return NextResponse.json({ error: "Failed to load cards" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const actor = session.user as SessionUser;

  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Card details are required" }, { status: 400 });
    const uid = typeof body.uid === "string" ? body.uid.trim() : "";
    const userId = typeof body.userId === "string" ? body.userId : "";
    const design = body.design ?? "b";
    if (!uid || uid.length > 128 || /[\u0000-\u001f\u007f]/.test(uid) || !userId || !designs.includes(design)) {
      return NextResponse.json({ error: "UID, student, or design is invalid" }, { status: 400 });
    }
    const student = await prisma.user.findFirst({ where: { id: userId, role: "STUDENT" }, select: { id: true } });
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

    const card = await prisma.$transaction(async (tx) => {
      const created = await tx.card.create({ data: { uid, userId, design }, include: { user: true } });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "CREATE", entityType: "Card", entityId: created.id,
        newValues: { uid: created.uid, userId: created.userId, design: created.design, blocked: created.blocked },
        reason: "Administrator issued student card",
      } });
      return created;
    });
    return NextResponse.json({ card }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "That card UID is already assigned" }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to create card" }, { status: 500 });
  }
}
