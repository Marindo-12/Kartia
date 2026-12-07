import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { canAfford } from "@/lib/meritScore";

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { productId, userId } = body;

    if (!productId || !userId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Verify the user is buying for themselves (or is admin/teacher)
    const userRole = (session.user as any).role;
    if (userId !== (session.user as any).id && userRole !== "ADMIN" && userRole !== "TEACHER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Check affordability first (outside transaction for quick fail)
    const affordable = await canAfford(userId, productId);
    if (!affordable) {
      return NextResponse.json({ error: "Insufficient points" }, { status: 400 });
    }

    // Use a transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      // Get product with lock
      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        throw new Error("Product not found");
      }

      if (product.stock <= 0) {
        throw new Error("Product out of stock");
      }

      // Re-check balance inside transaction
      const transactions = await tx.transaction.findMany({
        where: { userId },
      });
      const balance = transactions.reduce((sum, t) => sum + t.amount, 0);

      if (balance < product.price) {
        throw new Error("Insufficient points");
      }

      // Decrease stock
      await tx.product.update({
        where: { id: productId },
        data: { stock: { decrement: 1 } },
      });

      // Create purchase transaction (negative amount) - STORE_PURCHASE source
      const purchaseTx = await tx.transaction.create({
        data: {
          userId,
          amount: -product.price,
          type: "STORE_PURCHASE",
          note: `Purchased: ${product.name}`,
          source: "STORE_PURCHASE",
        },
      });

      // Create order record
      await tx.order.create({
        data: {
          userId,
          productId,
          quantity: 1,
          total: product.price,
          commission: Math.round(product.price * (product.commissionRate || 0.05)),
        },
      });

      return { purchaseTx, newBalance: balance - product.price };
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("Purchase error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to purchase" }, { status: 400 });
  }
}