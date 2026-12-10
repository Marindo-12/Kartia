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

  try {
    const { id } = await params;
    const body = await request.json();
    if (typeof body.blocked !== "boolean") return NextResponse.json({ error: "blocked must be true or false" }, { status: 400 });
    if (!body.blocked && actor.role !== "ADMIN") return NextResponse.json({ error: "Only an administrator can reactivate a blocked card" }, { status: 403 });

    const card = await prisma.$transaction(async (tx) => {
      const current = await tx.card.findUnique({ where: { id }, include: { user: { select: { parentId: true } } } });
      if (!current) throw new Error("CARD_NOT_FOUND");
      const isOwner = current.userId === actor.id;
      const isLinkedParent = actor.role === "PARENT" && current.user.parentId === actor.id;
      if (actor.role !== "ADMIN" && !isOwner && !isLinkedParent) throw new Error("FORBIDDEN");
      if (current.blocked === body.blocked) return { id: current.id, uid: current.uid, design: current.design, blocked: current.blocked };

      const changed = await tx.card.updateMany({ where: { id, blocked: current.blocked }, data: { blocked: body.blocked } });
      if (changed.count !== 1) throw new Error("CARD_STATE_CHANGED");
      await tx.auditLog.create({ data: {
        actorId: actor.id,
        action: body.blocked ? "BLOCK" : "UNBLOCK",
        entityType: "Card",
        entityId: id,
        oldValues: { blocked: current.blocked },
        newValues: { blocked: body.blocked },
        reason: body.blocked ? "Card blocked by owner, parent, or administrator" : "Card reactivated by administrator",
      } });
      const updated = await tx.card.findUniqueOrThrow({ where: { id }, select: { id: true, uid: true, design: true, blocked: true } });
      return updated;
    });
    return NextResponse.json({ card });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update card";
    const status = message === "CARD_NOT_FOUND" ? 404 : message === "FORBIDDEN" ? 403 : message === "CARD_STATE_CHANGED" ? 409 : 500;
    return NextResponse.json({ error: status === 500 ? "Failed to update card" : message }, { status });
  }
}
