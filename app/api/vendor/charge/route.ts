import { auth } from "@/lib/auth";
import { enforceParentSpendingControls } from "@/lib/parentControls";
import { prisma } from "@/lib/prisma";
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
  if (!["VENDOR", "TEACHER", "ADMIN"].includes(actor.role ?? "")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    const { cardUid, amount, type, note, merchantId } = body;
    if (typeof cardUid !== "string" || !cardUid || typeof merchantId !== "string" || !merchantId || !Number.isSafeInteger(amount) || typeof type !== "string" || !type.trim()) {
      return NextResponse.json({ error: "Card, merchant, integer amount, and payment type are required" }, { status: 400 });
    }
    if (amount >= 0) return NextResponse.json({ error: "Amount must be negative for charges" }, { status: 400 });
    if (!["BUS", "BUVETTE", "STORE", "CUSTOM", "MERCHANT_PAYMENT"].includes(type)) return NextResponse.json({ error: "Invalid payment type" }, { status: 400 });

    const result = await prisma.$transaction(async (tx) => {
      const merchant = await tx.merchantPartner.findFirst({
        where: { id: merchantId, isActive: true, ...(actor.role === "VENDOR" ? { ownerId: actor.id } : {}) },
        select: { id: true, name: true, commissionRate: true },
      });
      if (!merchant) throw new Error("Merchant is unavailable for this account");
      if (!Number.isFinite(merchant.commissionRate) || merchant.commissionRate < 0 || merchant.commissionRate > 1) throw new Error("Merchant commission is invalid");

      const card = await tx.card.findUnique({ where: { uid: cardUid }, include: { user: { select: { id: true, name: true } } } });
      if (!card) throw new Error("Card not found");
      if (card.blocked) throw new Error("Card is blocked");
      if (card.userId === actor.id) throw new Error("You cannot charge your own card");
      if (card.user) await enforceParentSpendingControls(tx, card.userId, Math.abs(amount));

      const balanceAggregate = await tx.transaction.aggregate({
        where: { userId: card.userId, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] }, _sum: { amount: true },
      });
      const balance = balanceAggregate._sum.amount ?? 0;
      if (balance + amount < 0) throw new Error("Insufficient balance");

      const transaction = await tx.transaction.create({ data: {
        userId: card.userId,
        amount,
        type: type.trim().slice(0, 80),
        note: typeof note === "string" && note.trim() ? note.trim().slice(0, 500) : `${type.trim()} payment by ${actor.name ?? "vendor"}`,
        source: "VENDOR_PAYMENT",
      } });
      const commission = Math.round(Math.abs(amount) * merchant.commissionRate);
      const merchantTransaction = await tx.merchantTransaction.create({ data: {
        merchantId: merchant.id,
        userId: card.userId,
        amount,
        type: type.trim().slice(0, 80),
        note: typeof note === "string" && note.trim() ? note.trim().slice(0, 500) : `${type.trim()} payment`,
        commission,
        externalRef: transaction.id,
      } });
      return { transaction, merchantTransaction, merchant: merchant.name, commission, merchantNet: Math.abs(amount) - commission, balance: balance + amount, studentName: card.user.name };
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ success: true, ...result, newBalance: result.balance });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to process payment";
    const status = message === "Card not found" ? 404 : message.includes("Merchant is unavailable") ? 404 : message === "Insufficient balance" || message.includes("limit") || message.includes("blocked") || message.includes("own card") || message.includes("commission") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
