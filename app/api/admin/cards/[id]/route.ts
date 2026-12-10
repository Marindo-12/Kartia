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

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const actor = session.user as SessionUser;

  try {
    const { id } = await params;
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== 1 || !designs.includes(body.design)) {
      return NextResponse.json({ error: "Only a valid card design can be edited" }, { status: 400 });
    }
    const card = await prisma.$transaction(async (tx) => {
      const current = await tx.card.findUnique({ where: { id } });
      if (!current) throw new Error("CARD_NOT_FOUND");
      if (current.design === body.design) return tx.card.findUniqueOrThrow({ where: { id }, include: { user: true } });
      const updated = await tx.card.update({ where: { id }, data: { design: body.design }, include: { user: true } });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "UPDATE", entityType: "Card", entityId: id,
        oldValues: { design: current.design }, newValues: { design: updated.design },
        reason: "Administrator changed card design",
      } });
      return updated;
    });
    return NextResponse.json({ card });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update card";
    const status = message === "CARD_NOT_FOUND" ? 404 : 500;
    return NextResponse.json({ error: status === 500 ? "Failed to update card" : message }, { status });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const actor = session.user as SessionUser;

  try {
    const { id } = await params;
    await prisma.$transaction(async (tx) => {
      const card = await tx.card.findUnique({ where: { id } });
      if (!card) throw new Error("CARD_NOT_FOUND");
      if (!card.blocked) throw new Error("BLOCK_CARD_FIRST");
      await tx.card.delete({ where: { id } });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "DELETE", entityType: "Card", entityId: id,
        oldValues: { uid: card.uid, userId: card.userId, design: card.design, blocked: card.blocked },
        reason: "Administrator removed a blocked card record",
      } });
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete card";
    const status = message === "CARD_NOT_FOUND" ? 404 : message === "BLOCK_CARD_FIRST" ? 409 : 500;
    return NextResponse.json({ error: status === 500 ? "Failed to delete card" : message }, { status });
  }
}
