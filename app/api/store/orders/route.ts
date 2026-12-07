import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type"); // "purchases" | "sales"
  const status = searchParams.get("status"); // PENDING, DELIVERED, CONFIRMED, DISPUTED

  try {
    if (type === "sales") {
      // Get orders where the user is the seller
      const products = await prisma.product.findMany({
        where: { sellerId: userId },
        select: { id: true },
      });

      const productIds = products.map((p) => p.id);

      const where: any = {
        productId: { in: productIds },
      };

      if (status) {
        where.deliveryStatus = status;
      }

      const orders = await prisma.order.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
          product: {
            select: { id: true, name: true, price: true, images: true, category: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({ orders });
    } else {
      // Get user's purchases
      const where: any = { userId };

      if (status) {
        where.deliveryStatus = status;
      }

      const orders = await prisma.order.findMany({
        where,
        include: {
          product: {
            select: { id: true, name: true, price: true, images: true, category: true, sellerId: true },
            include: {
              seller: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({ orders });
    }
  } catch (error) {
    console.error("Fetch orders error:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}