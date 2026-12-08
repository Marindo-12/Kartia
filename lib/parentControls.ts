import { Prisma } from "@prisma/client";

const spendSources = ["STORE_PURCHASE", "VENDOR_PAYMENT"] as const;

function utcDayStart(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function utcMonthStart(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

/** Enforce the linked parent's shared household limits while the purchase is in its DB transaction. */
export async function enforceParentSpendingControls(
  tx: Prisma.TransactionClient,
  studentId: string,
  amount: number,
  category?: string | null,
) {
  const student = await tx.user.findUnique({ where: { id: studentId }, select: { parentId: true } });
  if (!student?.parentId) return;
  const profile = await tx.parentProfile.findUnique({ where: { userId: student.parentId } });
  if (!profile) return;

  const normalizedCategory = category?.trim().toUpperCase();
  if (normalizedCategory && profile.blockedCategories.some((blocked) => blocked.toUpperCase() === normalizedCategory)) {
    throw new Error("This category is blocked by your parent");
  }

  const childIds = await tx.user.findMany({ where: { parentId: student.parentId }, select: { id: true } });
  const userIds = childIds.map((child) => child.id);
  if (userIds.length === 0) return;
  const now = new Date();
  const [daily, monthly] = await Promise.all([
    tx.transaction.aggregate({
      where: { userId: { in: userIds }, source: { in: [...spendSources] }, amount: { lt: 0 }, isContested: false, createdAt: { gte: utcDayStart(now) } },
      _sum: { amount: true },
    }),
    tx.transaction.aggregate({
      where: { userId: { in: userIds }, source: { in: [...spendSources] }, amount: { lt: 0 }, isContested: false, createdAt: { gte: utcMonthStart(now) } },
      _sum: { amount: true },
    }),
  ]);
  const dailySpent = Math.abs(daily._sum.amount ?? 0);
  const monthlySpent = Math.abs(monthly._sum.amount ?? 0);
  if (profile.spendLimitDaily !== null && dailySpent + amount > profile.spendLimitDaily) {
    throw new Error("This purchase exceeds the household daily spending limit");
  }
  if (profile.spendLimitMonthly !== null && monthlySpent + amount > profile.spendLimitMonthly) {
    throw new Error("This purchase exceeds the household monthly spending limit");
  }
}
