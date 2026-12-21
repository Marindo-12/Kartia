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

  const userRole = (session.user as SessionUser).role;

  if (userRole !== "ADMIN" && userRole !== "TEACHER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const dispute = await prisma.dispute.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            product: {
              select: { id: true, name: true, price: true, sellerId: true, description: true, images: true },
              include: {
                seller: { select: { id: true, name: true, email: true } },
              },
            },
          },
        },
        openedBy: { select: { id: true, name: true, email: true } },
        resolvedBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
    }

    return NextResponse.json({ dispute });
  } catch (error) {
    console.error("Fetch dispute error:", error);
    return NextResponse.json({ error: "Failed to fetch dispute" }, { status: 500 });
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
  const userRole = (session.user as SessionUser).role;

  if (userRole !== "ADMIN" && userRole !== "TEACHER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { action, resolution } = body; // action: "resolve_buyer" | "resolve_seller" | "close"

    const result = await prisma.$transaction(async (tx) => {
      const dispute = await tx.dispute.findUnique({ where: { id }, include: { order: { include: { product: true } } } });
      if (!dispute) throw new Error("Dispute not found");
      if (dispute.status !== "OPEN" || dispute.order.deliveryStatus !== "DISPUTED") throw new Error("Dispute already resolved");
      const resolutionText = typeof resolution === "string" ? resolution.trim().slice(0, 1000) : "";
      if (!resolutionText) throw new Error("Resolution note is required");

      let newStatus: string;
      if (action === "resolve_buyer") newStatus = "RESOLVED_BUYER";
      else if (action === "resolve_seller") newStatus = "RESOLVED_SELLER";
      else if (action === "close") newStatus = "CLOSED";
      else throw new Error("Invalid action");

      const changed = await tx.dispute.updateMany({ where: { id, status: "OPEN" }, data: {
        status: newStatus, resolution: resolutionText, resolvedById: userId, resolvedAt: new Date(),
      } });
      if (changed.count !== 1) throw new Error("Dispute already resolved");

      if (action === "resolve_buyer") {
        const existingRefund = await tx.transaction.findFirst({ where: { source: "REFUND", metadata: { path: ["orderId"], equals: dispute.orderId } }, select: { id: true } });
        if (existingRefund) throw new Error("Order refund was already recorded");
        await tx.transaction.create({ data: {
          userId: dispute.order.userId, amount: dispute.order.total, type: "REFUND", source: "REFUND",
          note: `Dispute refund for order ${dispute.orderId}`,
          metadata: { orderId: dispute.orderId },
        } });
        await tx.product.update({ where: { id: dispute.order.productId }, data: { stock: { increment: dispute.order.quantity } } });
        await tx.order.update({ where: { id: dispute.orderId }, data: { deliveryStatus: "DISPUTED" } });
      } else if (action === "resolve_seller") {
        await tx.order.update({ where: { id: dispute.orderId }, data: { deliveryStatus: "CONFIRMED", deliveryConfirmedAt: new Date() } });
        const sellerAmount = dispute.order.total - dispute.order.commission;
        if (sellerAmount > 0) {
          const existingPayout = await tx.transaction.findFirst({ where: { source: "PEER_TRANSFER", metadata: { path: ["orderId"], equals: dispute.orderId } }, select: { id: true } });
          if (existingPayout) throw new Error("Order payout was already recorded");
          await tx.transaction.create({ data: {
          userId: dispute.order.product.sellerId, amount: sellerAmount, type: "PEER_SALE", source: "PEER_TRANSFER",
          validationMethod: "PEER_AGREEMENT", note: `Sale payout for order ${dispute.orderId}`,
          metadata: { orderId: dispute.orderId, commission: dispute.order.commission },
          } });
        }
      } else {
        await tx.order.update({ where: { id: dispute.orderId }, data: { deliveryStatus: "PENDING" } });
      }
      return tx.dispute.findUniqueOrThrow({ where: { id } });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ dispute: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to resolve dispute";
    const status = message === "Dispute not found" ? 404 : message === "Forbidden" ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
