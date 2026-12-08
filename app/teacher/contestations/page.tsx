import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ContestationsClient } from "./ContestationsClient";

export const dynamic = "force-dynamic";

export default async function ContestationsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "TEACHER" && actor.role !== "ADMIN") redirect("/dashboard");

  const contestations = await prisma.contestation.findMany({
    where: { status: "PENDING", ...(actor.role === "TEACHER" ? { transaction: { validatorId: actor.id } } : {}) },
    include: {
      user: { select: { name: true } },
      transaction: { select: { id: true, amount: true, type: true, note: true, source: true, createdAt: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return <ContestationsClient contestations={contestations} />;
}
