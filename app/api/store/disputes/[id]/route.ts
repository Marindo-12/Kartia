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

  const userRole = (session.user as any).role;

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

  const userId = (session.user as any).id;
  const userRole = (session.user as any).role;

  if (userRole !== "ADMIN" && userRole !== "TEACHER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { action, resolution } = body; // action: "resolve_buyer" | "resolve_seller" | "close"

    const dispute = await prisma.dispute.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
    }

    if (dispute.status !== "OPEN") {
      return NextResponse.json({ error: "Dispute already resolved" }, { status: 400 });
    }

    let newStatus: string;
    let refundAmount = 0;

    if (action === "resolve_buyer") {
      // Buyer wins - refund buyer, return product to seller
      newStatus = "RESOLVED_BUYER";
      refundAmount = dispute.order.total;
    } else if (action === "resolve_seller") {
      // Seller wins - release funds to seller (already happened at purchase), confirm delivery
      newStatus = "RESOLVED_SELLER";
    } else if (action === "close") {
      // Close without resolution
      newStatus = "CLOSED";
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    // Update dispute
    const updatedDispute = await prisma.dispute.update({
      where: { id },
      data: {
        status: newStatus,
        resolution: resolution || action,
        resolvedById: userId,
        resolvedAt: new Date(),
      },
    });

    // If buyer wins, refund the buyer
    if (action === "resolve_buyer" && refundAmount > 0) {
      await prisma.$transaction(async (tx) => {
        // Refund buyer
        await tx.transaction.create({
          data: {
            userId: dispute.order.userId,
            amount: refundAmount,
            type: "REFUND",
            source: "REFUND",
            note: `Dispute resolved in buyer's favor: ${dispute.order.product.name}`,
          },
        });

        // Update order status
        await tx.order.update({
          where: { id: dispute.orderId },
          data: { deliveryStatus: "DISPUTED" }, // Keep as disputed but resolved
        });

        // Return stock to seller
        await tx.product.update({
          where: { id: dispute.order.productId },
          data: { stock: { increment: 1 } },
        });
      });
    } else if (action === "resolve_seller") {
      // Seller wins - confirm delivery
      await prisma.order.update({
        where: { id: dispute.orderId },
        data: { deliveryStatus: "CONFIRMED", deliveryConfirmedAt: new Date() },
      });
    } else if (action === "close") {
      await prisma.order.update({
        where: { id: dispute.orderId },
        data: { deliveryStatus: "PENDING" }, // Reset to pending
      });
    }

    return NextResponse.json({ dispute: updatedDispute });
  } catch (error) {
    console.error("Resolve dispute error:", error);
    return NextResponse.json({ error: "Failed to resolve dispute" }, { status: 500 });
  }
}