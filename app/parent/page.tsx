import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ParentControlsClient } from "./ParentControlsClient";

const spendingSources = ["STORE_PURCHASE", "VENDOR_PAYMENT"] as const;
function startOfUtcDay() { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())); }
function startOfUtcMonth() { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)); }

export default async function ParentPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "PARENT") redirect("/dashboard");

  const [children, profile] = await Promise.all([
    prisma.user.findMany({ where: { parentId: actor.id, role: "STUDENT" }, select: { id: true, name: true, schoolLevel: true }, orderBy: { name: "asc" } }),
    prisma.parentProfile.findUnique({ where: { userId: actor.id }, select: { spendLimitDaily: true, spendLimitMonthly: true, blockedCategories: true } }),
  ]);
  const childIds = children.map((child) => child.id);
  const [balances, dailySpending, monthlySpending] = childIds.length ? await Promise.all([
    prisma.transaction.groupBy({ by: ["userId"], where: { userId: { in: childIds }, isContested: false }, _sum: { amount: true } }),
    prisma.transaction.groupBy({ by: ["userId"], where: { userId: { in: childIds }, source: { in: [...spendingSources] }, amount: { lt: 0 }, isContested: false, createdAt: { gte: startOfUtcDay() } }, _sum: { amount: true } }),
    prisma.transaction.groupBy({ by: ["userId"], where: { userId: { in: childIds }, source: { in: [...spendingSources] }, amount: { lt: 0 }, isContested: false, createdAt: { gte: startOfUtcMonth() } }, _sum: { amount: true } }),
  ]) : [[], [], []];
  const toMap = (rows: Array<{ userId: string; _sum: { amount: number | null } }>) => new Map(rows.map((row) => [row.userId, row._sum.amount ?? 0]));
  const balanceMap = toMap(balances); const dailyMap = toMap(dailySpending); const monthlyMap = toMap(monthlySpending);
  const visibleChildren = children.map((child) => ({
    ...child, points: balanceMap.get(child.id) ?? 0,
    spentToday: Math.abs(dailyMap.get(child.id) ?? 0), spentThisMonth: Math.abs(monthlyMap.get(child.id) ?? 0),
  }));

  return <ParentControlsClient
    children={visibleChildren}
    initialControls={profile ?? { spendLimitDaily: null, spendLimitMonthly: null, blockedCategories: [] }}
  />;
}
