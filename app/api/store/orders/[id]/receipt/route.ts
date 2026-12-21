import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signStoreReceipt } from "@/lib/storeReceipt";
import { NextResponse } from "next/server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const user = session.user as { id: string; role?: string };
  const order = await prisma.order.findUnique({
    where: { id },
    select: { id: true, userId: true, productId: true, quantity: true, total: true, commission: true, createdAt: true },
  });
  if (!order) return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
  if (order.userId !== user.id && user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const receipt = {
    orderId: order.id,
    buyerId: order.userId,
    productId: order.productId,
    quantity: order.quantity,
    total: order.total,
    commission: order.commission,
    purchasedAt: order.createdAt,
  };
  return NextResponse.json({ receipt: { ...receipt, purchasedAt: receipt.purchasedAt.toISOString(), signature: signStoreReceipt(receipt) } });
}
