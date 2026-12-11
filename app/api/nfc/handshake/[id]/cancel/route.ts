import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as SessionUser).id;
  const { id } = await params;

  try {
    const handshake = await prisma.nFCHandshake.findUnique({
      where: { id },
      include: { order: { include: { product: true } } },
    });

    if (!handshake) {
      return NextResponse.json({ error: "Handshake not found" }, { status: 404 });
    }

    // Only buyer or seller can cancel
    const isBuyer = handshake.buyerId === userId;
    const isSeller = handshake.sellerId === userId;
    const isAdmin = (session.user as SessionUser).role === "ADMIN";

    if (!isBuyer && !isSeller && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (handshake.status !== "PENDING") {
      return NextResponse.json({ error: "Can only cancel pending handshakes" }, { status: 400 });
    }

    if (handshake.expiresAt < new Date()) {
      return NextResponse.json({ error: "Handshake already expired" }, { status: 400 });
    }

    const cancelled = await prisma.$transaction(async (tx) => {
      const updated = await tx.nFCHandshake.updateMany({
        where: { id: handshake.id, status: "PENDING" },
        data: { status: "CANCELLED" },
      });
      if (updated.count !== 1) throw new Error("Handshake no longer pending");

      // Reset order delivery status if it was set to DELIVERED via this handshake
      if (handshake.orderId) {
        await tx.order.updateMany({
          where: { id: handshake.orderId, nfcHandshakeId: handshake.id },
          data: { deliveryStatus: "PENDING", nfcHandshakeId: null },
        });
      }

      return tx.nFCHandshake.findUniqueOrThrow({ where: { id: handshake.id } });
    });

    return NextResponse.json({ handshake: cancelled });
  } catch (error) {
    console.error("NFC handshake cancel error:", error);
    return NextResponse.json({ error: "Failed to cancel handshake" }, { status: 500 });
  }
}