import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT" && actor.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const card = await prisma.card.findUnique({ where: { id }, select: { userId: true, user: { select: { parentId: true } } } });
    if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 });
    const isOwner = actor.role === "STUDENT" && card.userId === actor.id;
    const isParent = actor.role === "PARENT" && card.user.parentId === actor.id;
    if (!isOwner && !isParent) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const replacementRequest = await prisma.cardReplacementRequest.findFirst({
      where: { cardId: id },
      select: { id: true, status: true, reason: true, reviewNote: true, createdAt: true, replacementCard: { select: { uid: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ replacementRequest });
  } catch {
    return NextResponse.json({ error: "Could not load replacement request" }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT" && actor.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Request details are required" }, { status: 400 });
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length > 500) return NextResponse.json({ error: "Reason must be 500 characters or fewer" }, { status: 400 });

    const replacementRequest = await prisma.$transaction(async (tx) => {
      const card = await tx.card.findUnique({ where: { id }, select: { id: true, userId: true, blocked: true, user: { select: { parentId: true } } } });
      if (!card) throw new Error("CARD_NOT_FOUND");
      const isOwner = actor.role === "STUDENT" && card.userId === actor.id;
      const isParent = actor.role === "PARENT" && card.user.parentId === actor.id;
      if (!isOwner && !isParent) throw new Error("FORBIDDEN");
      if (!card.blocked) throw new Error("BLOCK_CARD_FIRST");
      const existing = await tx.cardReplacementRequest.findFirst({ where: { cardId: id, status: "PENDING" } });
      if (existing) return { request: existing, created: false };

      const created = await tx.cardReplacementRequest.create({ data: { cardId: id, requestedById: actor.id, reason: reason || null } });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "CREATE", entityType: "CardReplacementRequest", entityId: created.id,
        newValues: { cardId: id, status: created.status, reason: created.reason },
        reason: "Student or linked parent requested a blocked card replacement",
      } });
      return { request: created, created: true };
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ replacementRequest: replacementRequest.request }, { status: replacementRequest.created ? 201 : 200 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2034") {
      return NextResponse.json({ error: "A replacement request was submitted concurrently; reload to check its status" }, { status: 409 });
    }
    const message = error instanceof Error ? error.message : "Could not request card replacement";
    const status = message === "CARD_NOT_FOUND" ? 404 : message === "FORBIDDEN" ? 403 : message === "BLOCK_CARD_FIRST" ? 409 : 500;
    return NextResponse.json({ error: status === 500 ? "Could not request card replacement" : message }, { status });
  }
}
