import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;
  const { id } = await params;

  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        product: {
          select: { id: true, name: true, price: true, images: true, category: true, sellerId: true, description: true },
          include: {
            seller: {
              select: { id: true, name: true, email: true },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Check authorization: buyer or seller
    const isBuyer = order.userId === userId;
    const isSeller = order.product.sellerId === userId;
    const isAdmin = (session.user as any).role === "ADMIN";

    if (!isBuyer && !isSeller && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ order, isBuyer, isSeller });
  } catch (error) {
    console.error("Fetch order error:", error);
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;
  const { id } = await params;

  try {
    const body = await request.json();
    const { action, nfcHandshakeId, deliveryMethod } = body;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { product: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isBuyer = order.userId === userId;
    const isSeller = order.product.sellerId === userId;

    // Handle different actions
    if (action === "mark_delivered") {
      // Seller marks as delivered
      if (!isSeller) {
        return NextResponse.json({ error: "Only seller can mark as delivered" }, { status: 403 });
      }

      if (order.deliveryStatus !== "PENDING") {
        return NextResponse.json({ error: "Order already delivered or confirmed" }, { status: 400 });
      }

      const updatedOrder = await prisma.order.update({
        where: { id },
        data: {
          deliveryStatus: "DELIVERED",
          deliveryMethod: deliveryMethod || "IN_PERSON",
          nfcHandshakeId: nfcHandshakeId || null,
        },
      });

      return NextResponse.json({ order: updatedOrder });
    }

    if (action === "confirm_delivery") {
      // Buyer confirms delivery (completes the transaction)
      if (!isBuyer) {
        return NextResponse.json({ error: "Only buyer can confirm delivery" }, { status: 403 });
      }

      if (order.deliveryStatus !== "DELIVERED" && order.deliveryStatus !== "PENDING") {
        return NextResponse.json({ error: "Order not in deliverable state" }, { status: 400 });
      }

      // If NFC handoff, verify the handshake
      if (deliveryMethod === "NFC_HANDOFF" && nfcHandshakeId) {
        // Verify NFC handshake - both parties tapped cards
        const handshake = await prisma.nFCHandshake.findUnique({
          where: { id: nfcHandshakeId },
        });

        if (!handshake || handshake.buyerId !== userId || handshake.sellerId !== order.product.sellerId) {
          return NextResponse.json({ error: "Invalid NFC handshake" }, { status: 400 });
        }

        if (handshake.status !== "COMPLETED") {
          return NextResponse.json({ error: "NFC handshake not completed" }, { status: 400 });
        }

        // Mark handshake as used
        await prisma.nFCHandshake.update({
          where: { id: nfcHandshakeId },
          data: { status: "USED", usedAt: new Date() },
        });
      }

      const updatedOrder = await prisma.order.update({
        where: { id },
        data: {
          deliveryStatus: "CONFIRMED",
          deliveryConfirmedAt: new Date(),
          deliveryMethod: deliveryMethod || order.deliveryMethod,
          nfcHandshakeId: nfcHandshakeId || order.nfcHandshakeId,
        },
      });

      // Release commission to seller (seller already received payment minus commission at purchase)
      // The commission was already deducted at purchase time

      return NextResponse.json({ order: updatedOrder });
    }

    if (action === "open_dispute") {
      // Either party can open a dispute
      if (!isBuyer && !isSeller) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      if (order.deliveryStatus === "DISPUTED") {
        return NextResponse.json({ error: "Dispute already open" }, { status: 400 });
      }

      if (order.deliveryStatus === "CONFIRMED") {
        return NextResponse.json({ error: "Cannot dispute confirmed order" }, { status: 400 });
      }

      const { reason } = body;
      if (!reason) {
        return NextResponse.json({ error: "Dispute reason required" }, { status: 400 });
      }

      const updatedOrder = await prisma.order.update({
        where: { id },
        data: {
          deliveryStatus: "DISPUTED",
        },
      });

      // Create dispute record
      await prisma.dispute.create({
        data: {
          orderId: id,
          openedById: userId,
          reason,
          status: "OPEN",
        },
      });

      return NextResponse.json({ order: updatedOrder });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Order action error:", error);
    return NextResponse.json({ error: "Failed to process order action" }, { status: 500 });
  }
}