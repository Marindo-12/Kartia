import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as SessionUser).id;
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
    const isAdmin = (session.user as SessionUser).role === "ADMIN";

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

  const userId = (session.user as SessionUser).id;
  const { id } = await params;

  try {
    const body = await request.json();
    const { action, nfcHandshakeId, deliveryMethod } = body;
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { product: true } });
      if (!order) throw new Error("Order not found");
      const isBuyer = order.userId === userId;
      const isSeller = order.product.sellerId === userId;

      if (action === "mark_delivered") {
        if (!isSeller) throw new Error("Only seller can mark as delivered");
        const updated = await tx.order.updateMany({
          where: { id, deliveryStatus: "PENDING" },
          data: { deliveryStatus: "DELIVERED", deliveryMethod: deliveryMethod === "DIGITAL" ? "DIGITAL" : "IN_PERSON" },
        });
        if (updated.count !== 1) throw new Error("Order is no longer pending");
        return tx.order.findUniqueOrThrow({ where: { id } });
      }

      if (action === "confirm_delivery") {
        if (!isBuyer) throw new Error("Only buyer can confirm delivery");
        const method = deliveryMethod ?? order.deliveryMethod ?? "IN_PERSON";
        if (method !== "IN_PERSON" && method !== "DIGITAL" && method !== "NFC_HANDOFF") throw new Error("Invalid delivery method");
        if (order.deliveryStatus !== "DELIVERED") {
          throw new Error("Order not in deliverable state");
        }

        if (method === "NFC_HANDOFF") {
          const handshakeId = nfcHandshakeId ?? order.nfcHandshakeId;
          if (!handshakeId) throw new Error("NFC handshake is required");
          const consumed = await tx.nFCHandshake.updateMany({
            where: {
              id: handshakeId, orderId: id, buyerId: userId, sellerId: order.product.sellerId,
              status: "COMPLETED",
            },
            data: { status: "USED", usedAt: new Date() },
          });
          if (consumed.count !== 1) throw new Error("NFC handshake is invalid, expired, or already used");
        }

        const updated = await tx.order.updateMany({
          where: { id, deliveryStatus: order.deliveryStatus },
          data: { deliveryStatus: "CONFIRMED", deliveryConfirmedAt: new Date(), deliveryMethod: method, nfcHandshakeId: method === "NFC_HANDOFF" ? nfcHandshakeId ?? order.nfcHandshakeId : order.nfcHandshakeId },
        });
        if (updated.count !== 1) throw new Error("Order state changed; reload and try again");
        const sellerAmount = order.total - order.commission;
        if (sellerAmount > 0) {
          const existingPayout = await tx.transaction.findFirst({ where: { source: "PEER_TRANSFER", metadata: { path: ["orderId"], equals: order.id } }, select: { id: true } });
          if (existingPayout) throw new Error("Order payout was already recorded");
          await tx.transaction.create({
            data: {
              userId: order.product.sellerId, amount: sellerAmount, type: "PEER_SALE",
              source: "PEER_TRANSFER", validationMethod: "PEER_AGREEMENT",
              note: `Sale payout for order ${order.id}`,
              metadata: { orderId: order.id, commission: order.commission },
            },
          });
        }
        return tx.order.findUniqueOrThrow({ where: { id } });
      }

      if (action === "open_dispute") {
        if (!isBuyer && !isSeller) throw new Error("Forbidden");
        if (order.deliveryStatus === "CONFIRMED" || order.deliveryStatus === "DISPUTED") throw new Error("Order cannot be disputed in its current state");
        if (await tx.dispute.findUnique({ where: { orderId: id }, select: { id: true } })) throw new Error("This order already has a dispute");
        const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 1000) : "";
        if (!reason) throw new Error("Dispute reason required");
        const updated = await tx.order.updateMany({ where: { id, deliveryStatus: order.deliveryStatus }, data: { deliveryStatus: "DISPUTED" } });
        if (updated.count !== 1) throw new Error("Order state changed; reload and try again");
        await tx.dispute.create({ data: { orderId: id, openedById: userId, reason } });
        return tx.order.findUniqueOrThrow({ where: { id } });
      }

      throw new Error("Invalid action");
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ order: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to process order action";
    const status = message === "Order not found" ? 404 : message === "Forbidden" || message.startsWith("Only ") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
