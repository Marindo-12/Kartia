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
  if (actor.role !== "TEACHER" && actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { id } = await params;
    const body = await request.json();
    const decision = body.decision;
    const reviewNote = typeof body.reviewNote === "string" ? body.reviewNote.trim() : "";
    if (decision !== "ACCEPTED" && decision !== "REJECTED") return NextResponse.json({ error: "Choose ACCEPTED or REJECTED" }, { status: 400 });
    if (reviewNote.length < 3 || reviewNote.length > 1000) return NextResponse.json({ error: "A review note between 3 and 1,000 characters is required" }, { status: 400 });

    const result = await prisma.$transaction(async (tx) => {
      const contestation = await tx.contestation.findUnique({ where: { id }, include: { transaction: true } });
      if (!contestation) throw new Error("CONTESTATION_NOT_FOUND");
      if (actor.role === "TEACHER" && contestation.transaction.validatorId !== actor.id) throw new Error("FORBIDDEN");
      if (contestation.status !== "PENDING") throw new Error("ALREADY_REVIEWED");

      const reviewedAt = new Date();
      const updated = await tx.contestation.updateMany({ where: { id, status: "PENDING" }, data: {
        status: decision,
        reviewNote,
        reviewedById: actor.id,
        reviewedAt,
      } });
      if (updated.count !== 1) throw new Error("ALREADY_REVIEWED");

      if (decision === "REJECTED") {
        await tx.transaction.update({ where: { id: contestation.transactionId }, data: { isContested: false, contestedAt: null, contestationNote: null } });
      } else if (contestation.transaction.amount < 0) {
        await tx.transaction.create({ data: {
          userId: contestation.userId,
          amount: Math.abs(contestation.transaction.amount),
          type: "REFUND",
          source: "REFUND",
          validatorId: actor.id,
          validationMethod: actor.role === "TEACHER" ? "TEACHER_MANUAL" : "ADMIN_MANUAL",
          note: `Accepted contestation refund for transaction ${contestation.transactionId}`,
          metadata: { contestationId: id, originalTransactionId: contestation.transactionId },
        } });
        const merchantEntry = await tx.merchantTransaction.findFirst({ where: { externalRef: contestation.transactionId } });
        if (merchantEntry) await tx.merchantTransaction.create({ data: {
          merchantId: merchantEntry.merchantId,
          userId: merchantEntry.userId,
          amount: Math.abs(merchantEntry.amount),
          type: "REFUND",
          note: `Reversal for contested transaction ${contestation.transactionId}`,
          commission: -merchantEntry.commission,
          externalRef: `contestation-${id}`,
        } });
      }

      await tx.auditLog.create({ data: {
        actorId: actor.id,
        action: decision === "ACCEPTED" ? "ACCEPT_CONTESTATION" : "REJECT_CONTESTATION",
        entityType: "Contestation",
        entityId: id,
        oldValues: { status: "PENDING" },
        newValues: { status: decision, reviewNote },
        reason: reviewNote,
      } });
      return tx.contestation.findUniqueOrThrow({ where: { id }, include: { transaction: true } });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ contestation: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to review contestation";
    const status = message === "CONTESTATION_NOT_FOUND" ? 404 : message === "FORBIDDEN" ? 403 : message === "ALREADY_REVIEWED" ? 409 : 500;
    return NextResponse.json({ error: status === 500 ? "Failed to review contestation" : message }, { status });
  }
}
