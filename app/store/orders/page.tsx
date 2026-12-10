import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { StoreOrdersClient } from "./StoreOrdersClient";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export default async function StoreOrdersPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as SessionUser).id;

  // Fetch both purchases and sales
  const [purchases, sales] = await Promise.all([
    prisma.order.findMany({
      where: { userId },
      include: {
        product: {
          select: { id: true, name: true, price: true, images: true, category: true, sellerId: true },
          include: {
            seller: { select: { id: true, name: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      where: { sellerId: userId },
      select: { id: true },
    }).then(async (products) => {
      const productIds = products.map((p) => p.id);
      return prisma.order.findMany({
        where: { productId: { in: productIds } },
        include: {
          user: { select: { id: true, name: true, email: true } },
          product: { select: { id: true, name: true, price: true, images: true, category: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }),
  ]);

  return <StoreOrdersClient purchases={purchases} sales={sales} />;
}