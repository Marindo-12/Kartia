import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enforceParentSpendingControls } from "@/lib/parentControls";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const productId = typeof body.productId === "string" ? body.productId : "";
    const buyerId = (session.user as SessionUser).id;
    if (!productId) return NextResponse.json({ error: "Product ID is required" }, { status: 400 });

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product || product.moderationStatus !== "APPROVED") throw new Error("Product is unavailable");
      if (product.sellerId === buyerId) throw new Error("You cannot buy your own listing");
      if (product.price <= 0 || product.stock < 1) throw new Error("Product is out of stock");
      await enforceParentSpendingControls(tx, buyerId, product.price, product.category);

      const balance = await tx.transaction.aggregate({
        where: { userId: buyerId, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] },
        _sum: { amount: true },
      });
      const points = balance._sum.amount ?? 0;
      if (points < product.price) throw new Error("Insufficient points");

      const stock = await tx.product.updateMany({
        where: { id: product.id, stock: { gte: 1 }, moderationStatus: "APPROVED" },
        data: { stock: { decrement: 1 } },
      });
      if (stock.count !== 1) throw new Error("Product is out of stock");

      await tx.transaction.create({
        data: {
          userId: buyerId,
          amount: -product.price,
          type: "STORE_PURCHASE",
          source: "STORE_PURCHASE",
          note: `Purchased: ${product.name}`,
        },
      });

      const order = await tx.order.create({
        data: {
          userId: buyerId,
          productId: product.id,
          quantity: 1,
          total: product.price,
          commission: Math.round(product.price * (product.isStudentListing ? product.commissionRate : 0)),
        },
      });
      return { order, newBalance: points - product.price };
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to purchase";
    const status = message === "Insufficient points" ? 400 : message === "Product is unavailable" ? 404 : 409;
    return NextResponse.json({ error: message }, { status });
  }
}
