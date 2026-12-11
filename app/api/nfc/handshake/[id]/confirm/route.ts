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

    // Only buyer can confirm delivery
    if (handshake.buyerId !== userId) {
      return NextResponse.json({ error: "Only buyer can confirm delivery" }, { status: 403 });
    }

    if (handshake.status !== "COMPLETED") {
      return NextResponse.json({ error: "Handshake must be completed first" }, { status: 400 });
    }

    if (!handshake.orderId) {
      return NextResponse.json({ error: "No order associated with this handshake" }, { status: 400 });
    }
    const orderId = handshake.orderId;

    const confirmed = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { product: true },
      });

      if (!order) throw new Error("Order not found");
      if (order.userId !== userId) throw new Error("Not your order");
      if (order.deliveryStatus !== "DELIVERED") throw new Error("Order not delivered yet");
      if (order.nfcHandshakeId !== handshake.id) throw new Error("Order not linked to this handshake");

      // Update order to CONFIRMED
      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { deliveryStatus: "CONFIRMED", deliveryConfirmedAt: new Date() },
      });

      // Update handshake status to USED (completed and confirmed)
      await tx.nFCHandshake.update({
        where: { id: handshake.id },
        data: { status: "USED", usedAt: new Date() },
      });

      return updatedOrder;
    });

    return NextResponse.json({ order: confirmed });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to confirm delivery";
    const status = message.includes("not found") ? 404 : message.includes("Forbidden") || message.includes("Only buyer") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}