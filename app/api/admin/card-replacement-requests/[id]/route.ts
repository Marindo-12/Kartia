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
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const actor = session.user as SessionUser;

  try {
    const { id } = await params;
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Action details are required" }, { status: 400 });
    }
    const action = typeof body.action === "string" ? body.action : "";
    const reviewNote = typeof body.reviewNote === "string" ? body.reviewNote.trim() : "";
    const replacementCardUid = typeof body.replacementCardUid === "string" ? body.replacementCardUid.trim() : "";

    if (!["APPROVE", "REJECT"].includes(action)) {
      return NextResponse.json({ error: "Action must be APPROVE or REJECT" }, { status: 400 });
    }
    if (action === "APPROVE" && (!replacementCardUid || replacementCardUid.length > 128 || /[\u0000-\u001f\u007f]/.test(replacementCardUid))) {
      return NextResponse.json({ error: "Enter a valid replacement card UID" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.cardReplacementRequest.findUnique({
        where: { id },
        include: { card: { include: { user: true } } },
      });
      if (!existing) throw new Error("REQUEST_NOT_FOUND");
      if (existing.status !== "PENDING") throw new Error("ALREADY_REVIEWED");
      if (!existing.card.blocked) throw new Error("CARD_NOT_BLOCKED");

      if (action === "APPROVE") {
        const newCard = await tx.card.create({
          data: { uid: replacementCardUid, userId: existing.card.userId, design: existing.card.design, blocked: false },
          select: { id: true, uid: true },
        });

        await tx.cardReplacementRequest.update({
          where: { id },
          data: { status: "APPROVED", reviewedById: actor.id, reviewedAt: new Date(), reviewNote: reviewNote || null, replacementCardId: newCard.id },
        });

        await tx.auditLog.createMany({ data: [
          {
            actorId: actor.id, action: "APPROVE", entityType: "CardReplacementRequest", entityId: id,
            oldValues: { status: existing.status }, newValues: { status: "APPROVED", replacementCardId: newCard.id },
            reason: "Administrator approved card replacement request and issued replacement card",
          },
          {
            actorId: actor.id, action: "CREATE", entityType: "Card", entityId: newCard.id,
            newValues: { uid: newCard.uid, userId: existing.card.userId, design: existing.card.design, blocked: false, replacesCardId: existing.cardId },
            reason: "Replacement card issued for approved request",
          },
        ] });

        return { request: { ...existing, status: "APPROVED", replacementCard: newCard } };
      } else {
        await tx.cardReplacementRequest.update({
          where: { id },
          data: { status: "REJECTED", reviewedById: actor.id, reviewedAt: new Date(), reviewNote: reviewNote || null },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.id, action: "REJECT", entityType: "CardReplacementRequest", entityId: id,
            oldValues: { status: existing.status }, newValues: { status: "REJECTED", reviewNote: reviewNote || null },
            reason: "Administrator rejected card replacement request",
          },
        });

        return { request: { ...existing, status: "REJECTED" } };
      }
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ request: result.request });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "That card UID is already assigned" }, { status: 409 });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2034") {
      return NextResponse.json({ error: "Request state changed; reload and try again" }, { status: 409 });
    }
    const message = error instanceof Error ? error.message : "Could not process replacement request";
    const status = message === "REQUEST_NOT_FOUND" ? 404 : message === "ALREADY_REVIEWED" ? 409 : message === "CARD_NOT_BLOCKED" ? 409 : 500;
    return NextResponse.json({ error: status === 500 ? "Could not process replacement request" : message }, { status });
  }
}