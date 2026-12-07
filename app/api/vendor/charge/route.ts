import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { calculatePointsBalance } from "@/lib/meritScore";

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as any).role;
  if (userRole !== "VENDOR" && userRole !== "TEACHER" && userRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { cardUid, amount, type, note, vendorId } = body;

    if (!cardUid || typeof amount !== "number" || !type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (amount >= 0) {
      return NextResponse.json({ error: "Amount must be negative for charges" }, { status: 400 });
    }

    // Find card and user
    const card = await prisma.card.findUnique({
      where: { uid: cardUid },
      include: { user: true },
    });

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    if (card.blocked) {
      return NextResponse.json({ error: "Card is blocked" }, { status: 400 });
    }

    // Check user balance (spendable points only)
    const balance = await calculatePointsBalance(card.userId);

    if (balance + amount < 0) {
      return NextResponse.json({ error: "Insufficient balance", balance }, { status: 400 });
    }

    // Create transaction with VENDOR_PAYMENT source
    const transaction = await prisma.transaction.create({
      data: {
        userId: card.userId,
        amount,
        type,
        note: note || `${type} payment by ${(session.user as any).name}`,
        source: "VENDOR_PAYMENT",
      },
    });

    return NextResponse.json({
      success: true,
      transaction,
      newBalance: balance + amount,
      studentName: card.user.name,
    });
  } catch (error) {
    console.error("Vendor charge error:", error);
    return NextResponse.json({ error: "Failed to process payment" }, { status: 500 });
  }
}