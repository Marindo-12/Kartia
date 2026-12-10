import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const actor = session.user as SessionUser;

  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Replacement card details are required" }, { status: 400 });
    }
    const uid = typeof body.uid === "string" ? body.uid.trim() : "";
    if (!uid || uid.length > 128 || /[\u0000-\u001f\u007f]/.test(uid)) {
      return NextResponse.json({ error: "Enter a valid replacement card UID" }, { status: 400 });
    }
    const { id } = await params;
    const replacement = await prisma.$transaction(async (tx) => {
      const oldCard = await tx.card.findUnique({ where: { id } });
      if (!oldCard) throw new Error("CARD_NOT_FOUND");
      if (!oldCard.blocked) throw new Error("BLOCK_CARD_FIRST");

      const newCard = await tx.card.create({
        data: { uid, userId: oldCard.userId, design: oldCard.design, blocked: false },
        select: { id: true, uid: true, userId: true, design: true, blocked: true, createdAt: true },
      });
      await tx.auditLog.createMany({ data: [
        {
          actorId: actor.id, action: "REPLACE", entityType: "Card", entityId: oldCard.id,
          oldValues: { uid: oldCard.uid, blocked: oldCard.blocked },
          newValues: { uid: oldCard.uid, blocked: true, replacedByCardId: newCard.id },
          reason: "Administrator issued a replacement card",
        },
        {
          actorId: actor.id, action: "CREATE", entityType: "Card", entityId: newCard.id,
          newValues: { uid: newCard.uid, userId: newCard.userId, blocked: false, replacesCardId: oldCard.id },
          reason: "Replacement card issued; student account balance remains on the same user account",
        },
      ] });
      return { oldCard: { id: oldCard.id, uid: oldCard.uid, blocked: oldCard.blocked }, newCard };
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ replacement }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "That card UID is already assigned" }, { status: 409 });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2034") {
      return NextResponse.json({ error: "Card state changed; reload and try again" }, { status: 409 });
    }
    const message = error instanceof Error ? error.message : "Could not replace card";
    const status = message === "CARD_NOT_FOUND" ? 404 : message === "BLOCK_CARD_FIRST" ? 409 : 500;
    return NextResponse.json({ error: status === 500 ? "Could not replace card" : message }, { status });
  }
}
