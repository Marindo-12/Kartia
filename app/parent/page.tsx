import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ParentControlsClient } from "./ParentControlsClient";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const spendingSources = ["STORE_PURCHASE", "VENDOR_PAYMENT"] as const;
function startOfUtcDay() { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())); }
function startOfUtcMonth() { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)); }

export default async function ParentPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as SessionUser;
  if (actor.role !== "PARENT") redirect("/dashboard");

  const [children, profile, pendingRequests, allRequests] = await Promise.all([
    prisma.user.findMany({ where: { parentId: actor.id, role: "STUDENT" }, select: { id: true, name: true, schoolLevel: true, parentCompanyProfileConsent: true, cards: { select: { id: true, blocked: true } } }, orderBy: { name: "asc" } }),
    prisma.parentProfile.findUnique({ where: { userId: actor.id }, select: { spendLimitDaily: true, spendLimitMonthly: true, blockedCategories: true, notifications: true } }),
    prisma.cardReplacementRequest.findMany({
      where: { requestedById: actor.id, status: "PENDING" },
      select: { cardId: true },
    }),
    prisma.cardReplacementRequest.findMany({
      where: { requestedById: actor.id },
      include: {
        card: { select: { id: true, uid: true, userId: true, user: { select: { name: true } } } },
        replacementCard: { select: { id: true, uid: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const childIds = children.map((child) => child.id);
  const absenceWindow = new Date(new Date().getTime() - 14 * 24 * 60 * 60 * 1000);
  const [balances, dailySpending, monthlySpending, attendanceAlerts] = childIds.length ? await Promise.all([
    prisma.transaction.groupBy({ by: ["userId"], where: { userId: { in: childIds }, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] }, _sum: { amount: true } }),
    prisma.transaction.groupBy({ by: ["userId"], where: { userId: { in: childIds }, source: { in: [...spendingSources] }, amount: { lt: 0 }, createdAt: { gte: startOfUtcDay() } }, _sum: { amount: true } }),
    prisma.transaction.groupBy({ by: ["userId"], where: { userId: { in: childIds }, source: { in: [...spendingSources] }, amount: { lt: 0 }, createdAt: { gte: startOfUtcMonth() } }, _sum: { amount: true } }),
    prisma.attendance.findMany({ where: { userId: { in: childIds }, status: { in: ["ABSENT", "JUSTIFIED"] }, createdAt: { gte: absenceWindow } }, select: { id: true, userId: true, status: true, courseName: true, createdAt: true, user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]) : [[], [], [], []];
  const toMap = (rows: Array<{ userId: string; _sum: { amount: number | null } }>) => new Map(rows.map((row) => [row.userId, row._sum.amount ?? 0]));
  const balanceMap = toMap(balances); const dailyMap = toMap(dailySpending); const monthlyMap = toMap(monthlySpending);
  const visibleChildren = children.map((child) => ({
    ...child, points: balanceMap.get(child.id) ?? 0,
    spentToday: Math.abs(dailyMap.get(child.id) ?? 0), spentThisMonth: Math.abs(monthlyMap.get(child.id) ?? 0),
    cards: child.cards.map(card => ({
      ...card,
      hasPendingRequest: pendingRequests.some(r => r.cardId === card.id),
    })),
  }));

  const visibleAlerts = attendanceAlerts.map((attendance) => ({
    id: attendance.id,
    childName: attendance.user.name,
    status: attendance.status,
    courseName: attendance.courseName,
    createdAt: attendance.createdAt.toISOString(),
  }));

  return <ParentControlsClient
    childAccounts={visibleChildren}
    absenceAlerts={visibleAlerts}
    initialControls={profile ?? { spendLimitDaily: null, spendLimitMonthly: null, blockedCategories: [], notifications: true }}
    replacementRequests={allRequests.map((r) => ({
      ...r,
      status: r.status as "PENDING" | "APPROVED" | "REJECTED",
      createdAt: r.createdAt.toISOString(),
      reviewedAt: r.reviewedAt?.toISOString() ?? null,
    }))}
  />;
}
