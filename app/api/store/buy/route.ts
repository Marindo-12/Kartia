import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enforceParentSpendingControls } from "@/lib/parentControls";
import { NextResponse } from "next/server";
import { purchaseRateLimit } from "@/lib/middleware/rateLimit";
import { z } from "zod";
import { validateBody } from "@/lib/validators";

const storeBuySchema = z.object({
  items: z.array(z.object({ productId: z.string().cuid(), quantity: z.number().int().min(1).max(100) })).min(1).max(20),
});

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(request: Request) {
  // Apply rate limiting
  const rateLimitResponse = purchaseRateLimit(request as any);
  if (rateLimitResponse) return rateLimitResponse;

  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Validate request body with Zod
  const validation = await validateBody(request, storeBuySchema);
  if (!validation.success) return validation.error;

  const items = validation.data.items;
  const buyerId = (session.user as SessionUser).id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const quantities = new Map<string, number>();
      for (const item of items) quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
      const products = await tx.product.findMany({ where: { id: { in: [...quantities.keys()] }, moderationStatus: "APPROVED" } });
      if (products.length !== quantities.size) throw new Error("Product is unavailable");
      let total = 0;
      for (const product of products) {
        const quantity = quantities.get(product.id)!;
        if (product.sellerId === buyerId) throw new Error("You cannot buy your own listing");
        if (!Number.isSafeInteger(product.price) || product.price <= 0 || product.stock < quantity) throw new Error("Product is out of stock");
        total += product.price * quantity;
        await enforceParentSpendingControls(tx, buyerId, product.price * quantity, product.category);
      }
      if (!Number.isSafeInteger(total)) throw new Error("Invalid order total");
      const balance = await tx.transaction.aggregate({
        where: { userId: buyerId, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] },
        _sum: { amount: true },
      });
      const points = balance._sum.amount ?? 0;
      if (points < total) throw new Error("Insufficient points");
      const orders = [];
      for (const product of products) {
        const quantity = quantities.get(product.id)!;
        const itemTotal = product.price * quantity;
        const stock = await tx.product.updateMany({
          where: { id: product.id, stock: { gte: quantity }, moderationStatus: "APPROVED" },
          data: { stock: { decrement: quantity } },
        });
        if (stock.count !== 1) throw new Error("Product is out of stock");
        const order = await tx.order.create({ data: {
          userId: buyerId, productId: product.id, quantity, total: itemTotal,
          commission: Math.round(itemTotal * (product.isStudentListing ? product.commissionRate : 0)),
        } });
        await tx.transaction.create({ data: {
          userId: buyerId, amount: -itemTotal, type: "STORE_PURCHASE", source: "STORE_PURCHASE",
          note: `Store purchase ${order.id}: ${product.name}`,
          metadata: { orderId: order.id, productId: product.id, quantity, unitPrice: product.price },
        } });
        orders.push(order);
      }
      return { orders, total, newBalance: points - total };
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to purchase";
    const status = message === "Insufficient points" ? 400 : message === "Product is unavailable" ? 404 : 409;
    return NextResponse.json({ error: message }, { status });
  }
}
