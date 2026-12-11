import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { scanRateLimit } from "@/lib/middleware/rateLimit";
import { initiateHandshakeSchema, completeHandshakeSchema, validateBody } from "@/lib/validators";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(request: Request) {
  // Apply rate limiting
  const rateLimitResponse = scanRateLimit(request as any);
  if (rateLimitResponse) return rateLimitResponse;

  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as SessionUser).id;

  try {
    const body = await request.json();
    const { action } = body;

    if (action === "initiate") {
      // Validate initiate handshake request
      const validation = await validateBody(request, initiateHandshakeSchema);
      if (!validation.success) return validation.error;
      const { orderId } = validation.data;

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

      const handshake = await prisma.$transaction(async (tx) => {
        const existing = await tx.nFCHandshake.findFirst({
          where: { orderId, status: "PENDING", expiresAt: { gt: new Date() } },
          orderBy: { createdAt: "desc" },
        });
        if (existing) return existing;
        const created = await tx.nFCHandshake.create({
          data: {
            buyerId: userId,
            sellerId: order.product.sellerId,
            orderId,
            status: "PENDING",
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          },
        });
        await tx.order.update({ where: { id: order.id }, data: { nfcHandshakeId: created.id } });
        return created;
      }, { isolationLevel: "Serializable" });

      return NextResponse.json({ handshake });
    }

    if (action === "complete") {
      // Validate complete handshake request
      const validation = await validateBody(request, completeHandshakeSchema);
      if (!validation.success) return validation.error;
      const { orderId, buyerCardUid, sellerCardUid } = validation.data;

      // Find users by card UIDs
      const [buyerCard, sellerCard] = await Promise.all([
        prisma.card.findUnique({ where: { uid: buyerCardUid } }),
        prisma.card.findUnique({ where: { uid: sellerCardUid } }),
      ]);

      if (!buyerCard || !sellerCard || buyerCard.blocked || sellerCard.blocked) {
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
          orderId,
          status: "PENDING",
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
      });

      if (!pendingHandshake) {
        return NextResponse.json({ error: "No pending handshake found or expired" }, { status: 404 });
      }

      const completedHandshake = await prisma.$transaction(async (tx) => {
        const completed = await tx.nFCHandshake.updateMany({
          where: { id: pendingHandshake.id, status: "PENDING", expiresAt: { gt: new Date() } },
          data: { status: "COMPLETED" },
        });
        if (completed.count !== 1) throw new Error("Handshake expired or already completed");
        const orderUpdated = await tx.order.updateMany({
          where: { id: orderId, userId: buyerCard.userId, product: { sellerId: sellerCard.userId }, deliveryStatus: { in: ["PENDING", "DELIVERED"] } },
          data: { deliveryStatus: "DELIVERED", deliveryMethod: "NFC_HANDOFF", nfcHandshakeId: pendingHandshake.id },
        });
        if (orderUpdated.count !== 1) throw new Error("Order is no longer eligible for NFC handoff");
        return tx.nFCHandshake.findUniqueOrThrow({ where: { id: pendingHandshake.id } });
      });

      return NextResponse.json({ handshake: completedHandshake });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("NFC handshake error:", error);
    return NextResponse.json({ error: "Failed to process handshake" }, { status: 500 });
  }
}
