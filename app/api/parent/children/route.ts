import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const sources = ["STORE_PURCHASE", "VENDOR_PAYMENT"] as const;
const dayStart = () => { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())); };
const monthStart = () => { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)); };

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const [children, profile] = await Promise.all([
      prisma.user.findMany({ where: { parentId: actor.id, role: "STUDENT" }, select: { id: true, name: true, schoolLevel: true, parentCompanyProfileConsent: true }, orderBy: { name: "asc" } }),
      prisma.parentProfile.findUnique({ where: { userId: actor.id }, select: { spendLimitDaily: true, spendLimitMonthly: true, blockedCategories: true, notifications: true } }),
    ]);
    const childIds = children.map((child) => child.id);
    if (!childIds.length) return NextResponse.json({ children, controls: profile ?? { spendLimitDaily: null, spendLimitMonthly: null, blockedCategories: [], notifications: true } });

    const [balances, daily, monthly] = await Promise.all([
      prisma.transaction.groupBy({ by: ["userId"], where: { userId: { in: childIds }, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] }, _sum: { amount: true } }),
      prisma.transaction.groupBy({ by: ["userId"], where: { userId: { in: childIds }, source: { in: [...sources] }, amount: { lt: 0 }, createdAt: { gte: dayStart() } }, _sum: { amount: true } }),
      prisma.transaction.groupBy({ by: ["userId"], where: { userId: { in: childIds }, source: { in: [...sources] }, amount: { lt: 0 }, createdAt: { gte: monthStart() } }, _sum: { amount: true } }),
    ]);
    const asMap = (rows: Array<{ userId: string; _sum: { amount: number | null } }>) => new Map(rows.map((row) => [row.userId, row._sum.amount ?? 0]));
    const balanceMap = asMap(balances); const dailyMap = asMap(daily); const monthlyMap = asMap(monthly);
    return NextResponse.json({
      children: children.map((child) => ({
        ...child,
        points: balanceMap.get(child.id) ?? 0,
        spentToday: Math.abs(dailyMap.get(child.id) ?? 0),
        spentThisMonth: Math.abs(monthlyMap.get(child.id) ?? 0),
      })),
      controls: profile ?? { spendLimitDaily: null, spendLimitMonthly: null, blockedCategories: [], notifications: true },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load child accounts" }, { status: 500 });
  }
}
