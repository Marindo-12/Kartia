import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;

  try {
    const body = await request.json();
    const { action, orderId, buyerCardUid, sellerCardUid } = body;

    if (action === "initiate") {
      // Buyer initiates handshake by tapping their card
      if (!orderId) {
        return NextResponse.json({ error: "Order ID required" }, { status: 400 });
      }

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { product: true },
      });

      if (!order) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      }

      if (order.userId !== userId) {
        return NextResponse.json({ error: "Only buyer can initiate handshake" }, { status: 403 });
      }

      if (order.deliveryStatus !== "DELIVERED" && order.deliveryStatus !== "PENDING") {
        return NextResponse.json({ error: "Order not in deliverable state" }, { status: 400 });
      }

      // Create handshake - expires in 5 minutes
      const handshake = await prisma.nFCHandshake.create({
        data: {
          buyerId: userId,
          sellerId: order.product.sellerId,
          orderId,
          status: "PENDING",
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
      });

      return NextResponse.json({ handshake });
    }

    if (action === "complete") {
      // Seller completes handshake by tapping their card
      // Request contains both card UIDs (buyer's and seller's)
      if (!buyerCardUid || !sellerCardUid) {
        return NextResponse.json({ error: "Both card UIDs required" }, { status: 400 });
      }

      // Find users by card UIDs
      const buyerCard = await prisma.card.findUnique({ where: { uid: buyerCardUid } });
      const sellerCard = await prisma.card.findUnique({ where: { uid: sellerCardUid } });

      if (!buyerCard || !sellerCard) {
        return NextResponse.json({ error: "Invalid card UIDs" }, { status: 400 });
      }

      // The request must come from the seller's device
      if (sellerCard.userId !== userId) {
        return NextResponse.json({ error: "Only seller can complete handshake" }, { status: 403 });
      }

      // Find pending handshake matching these users
      const pendingHandshake = await prisma.nFCHandshake.findFirst({
        where: {
          buyerId: buyerCard.userId,
          sellerId: sellerCard.userId,
          status: "PENDING",
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
      });

      if (!pendingHandshake) {
        return NextResponse.json({ error: "No pending handshake found or expired" }, { status: 404 });
      }

      const completedHandshake = await prisma.nFCHandshake.update({
        where: { id: pendingHandshake.id },
        data: { status: "COMPLETED" },
      });

      return NextResponse.json({ handshake: completedHandshake });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("NFC handshake error:", error);
    return NextResponse.json({ error: "Failed to process handshake" }, { status: 500 });
  }
}