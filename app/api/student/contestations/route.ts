import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Only students can contest point transactions" }, { status: 403 });

  try {
    const body = await request.json();
    const transactionId = typeof body.transactionId === "string" ? body.transactionId.trim() : "";
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (!transactionId || transactionId.length > 100 || reason.length < 5 || reason.length > 1000) {
      return NextResponse.json({ error: "Transaction ID and a reason between 5 and 1,000 characters are required" }, { status: 400 });
    }

    const contestation = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findFirst({ where: { id: transactionId, userId: actor.id } });
      if (!transaction) throw new Error("TRANSACTION_NOT_FOUND");
      if (transaction.source === "STORE_PURCHASE" || transaction.type === "STORE_PURCHASE") throw new Error("USE_ORDER_DISPUTE");
      if (transaction.isContested) throw new Error("ALREADY_CONTESTED");
      const now = new Date();
      if (transaction.createdAt > now || transaction.createdAt.getTime() < now.getTime() - 48 * 60 * 60 * 1000) throw new Error("CONTESTATION_WINDOW_CLOSED");

      const created = await tx.contestation.create({ data: {
        userId: actor.id,
        transactionId,
        reason,
      } });
      const marked = await tx.transaction.updateMany({
        where: { id: transactionId, userId: actor.id, isContested: false },
        data: { isContested: true, contestedAt: now, contestationNote: reason },
      });
      if (marked.count !== 1) throw new Error("ALREADY_CONTESTED");
      await tx.auditLog.create({ data: {
        actorId: actor.id,
        action: "CONTEST",
        entityType: "Transaction",
        entityId: transactionId,
        newValues: { contestationId: created.id, reason },
        reason: "Student contested a point transaction",
      } });
      return created;
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ contestation }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "This transaction already has a contestation" }, { status: 409 });
    }
    const message = error instanceof Error ? error.message : "Failed to submit contestation";
    const status = message === "TRANSACTION_NOT_FOUND" ? 404 : message === "ALREADY_CONTESTED" ? 409 : ["USE_ORDER_DISPUTE", "CONTESTATION_WINDOW_CLOSED"].includes(message) ? 400 : 500;
    const errorText = message === "USE_ORDER_DISPUTE" ? "Use My Orders to dispute a marketplace purchase" : message === "CONTESTATION_WINDOW_CLOSED" ? "Point transactions can only be contested within 48 hours" : message;
    return NextResponse.json({ error: errorText }, { status });
  }
}
