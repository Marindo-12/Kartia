import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      totalStudents,
      totalTeachers,
      totalVendors,
      totalParents,
      totalCompanies,
      totalTransactions,
      recentTransactions,
      totalPointsInCirculation,
      totalMerchants,
      activeMerchants,
      totalEvents,
      activeEvents,
      totalProducts,
      approvedProducts,
      totalCards,
      activeCards,
      totalTeams,
      totalSeasons,
      activeSeason,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "TEACHER" } }),
      prisma.user.count({ where: { role: "VENDOR" } }),
      prisma.user.count({ where: { role: "PARENT" } }),
      prisma.user.count({ where: { role: "COMPANY" } }),
      prisma.transaction.count(),
      prisma.transaction.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.transaction.aggregate({
        where: { OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] },
        _sum: { amount: true },
      }),
      prisma.merchantPartner.count(),
      prisma.merchantPartner.count({ where: { isActive: true } }),
      prisma.companyEvent.count(),
      prisma.companyEvent.count({ where: { status: { in: ["PUBLISHED", "ONGOING"] } } }),
      prisma.product.count(),
      prisma.product.count({ where: { moderationStatus: "APPROVED" } }),
      prisma.card.count(),
      prisma.card.count({ where: { blocked: false } }),
      prisma.team.count(),
      prisma.season.count(),
      prisma.season.findFirst({ where: { isActive: true }, select: { id: true, name: true } }),
    ]);

    // Transactions by source
    const transactionsBySource = await prisma.transaction.groupBy({
      by: ["source"],
      _count: { source: true },
      _sum: { amount: true },
    });

    // Users by level
    const usersByLevel = await prisma.user.groupBy({
      by: ["level"],
      _count: { level: true },
    });

    // Recent user signups
    const recentSignups = await prisma.user.count({
      where: { createdAt: { gte: weekAgo } },
    });

    // Active students (with transactions in last week)
    const activeStudents = await prisma.user.count({
      where: {
        role: "STUDENT",
        txs: { some: { createdAt: { gte: weekAgo } } },
      },
    });

    // Average merit score
    const avgMeritScore = await prisma.user.aggregate({
      where: { role: "STUDENT" },
      _avg: { meritScore: true },
    });

    return NextResponse.json({
      overview: {
        users: {
          total: totalUsers,
          students: totalStudents,
          teachers: totalTeachers,
          vendors: totalVendors,
          parents: totalParents,
          companies: totalCompanies,
          recentSignups,
          activeStudents,
        },
        transactions: {
          total: totalTransactions,
          lastWeek: recentTransactions,
          pointsInCirculation: totalPointsInCirculation._sum.amount ?? 0,
        },
        merchants: {
          total: totalMerchants,
          active: activeMerchants,
        },
        events: {
          total: totalEvents,
          active: activeEvents,
        },
        store: {
          totalProducts,
          approvedProducts,
        },
        cards: {
          total: totalCards,
          active: activeCards,
        },
        teams: totalTeams,
        seasons: {
          total: totalSeasons,
          active: activeSeason,
        },
        usersByLevel: usersByLevel.map((l) => ({ level: l.level, count: l._count.level })),
        transactionsBySource: transactionsBySource.map((t) => ({
          source: t.source,
          count: t._count.source,
          totalAmount: t._sum.amount ?? 0,
        })),
        avgMeritScore: avgMeritScore._avg.meritScore ?? 0,
      },
    });
  } catch (error) {
    console.error("Admin analytics error:", error);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}