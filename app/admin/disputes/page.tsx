import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { AdminDisputesClient } from "./AdminDisputesClient";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export default async function AdminDisputesPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userRole = (session.user as SessionUser).role;

  if (userRole !== "ADMIN" && userRole !== "TEACHER") {
    redirect("/dashboard");
  }

  const disputes = await prisma.dispute.findMany({
    where: { status: "OPEN" },
    include: {
      order: {
        include: {
          user: { select: { id: true, name: true, email: true } },
          product: {
            select: { id: true, name: true, price: true, sellerId: true },
            include: {
              seller: { select: { id: true, name: true, email: true } },
            },
          },
        },
      },
      openedBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return <AdminDisputesClient disputes={disputes} />;
}