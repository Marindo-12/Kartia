import { prisma } from "@/lib/prisma";
import { verifyStoreReceipt } from "@/lib/storeReceipt";
import { NextResponse } from "next/server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    select: { id: true, userId: true, productId: true, quantity: true, total: true, commission: true, createdAt: true, product: { select: { name: true } } },
  });
  if (!order) return NextResponse.json({ valid: false }, { status: 404 });
  const facts = {
    orderId: order.id,
    buyerId: order.userId,
    productId: order.productId,
    quantity: order.quantity,
    total: order.total,
    commission: order.commission,
    purchasedAt: order.createdAt,
  };
  const signature = new URL(_request.url).searchParams.get("signature");
  const valid = verifyStoreReceipt(facts, signature);
  return NextResponse.json({ valid, ...(valid ? { receipt: { orderId: order.id, product: order.product.name, quantity: order.quantity, total: order.total, purchasedAt: order.createdAt } } : {}) });
}
