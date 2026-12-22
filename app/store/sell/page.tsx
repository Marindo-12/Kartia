import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import StoreSellClient from "./StoreSellClient";

export default async function StoreSellPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as { id: string }).id;
  const listings = await prisma.product.findMany({
    where: { sellerId: userId, isStudentListing: true },
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      price: true,
      stock: true,
      images: true,
      moderationStatus: true,
      rejectionReason: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return <StoreSellClient listings={listings} />;
}
