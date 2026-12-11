import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserBalance, getTransactionBreakdown } from "@/lib/meritScore";
import { NextResponse } from "next/server";
import { dateRangeSchema } from "@/lib/validators";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const dateRange = dateRangeSchema.safeParse(Object.fromEntries(searchParams.entries()));

  const where: Record<string, unknown> = { userId: actor.id };
  if (dateRange.success && (dateRange.data.startDate || dateRange.data.endDate)) {
    where.createdAt = {};
    if (dateRange.data.startDate) (where.createdAt as Record<string, Date>).gte = new Date(dateRange.data.startDate);
    if (dateRange.data.endDate) (where.createdAt as Record<string, Date>).lte = new Date(dateRange.data.endDate);
  }

  try {
    const [balance, breakdown, streak, missions, attendances, certificates, contestations, recentTx] = await Promise.all([
      getUserBalance(actor.id),
      getTransactionBreakdown(actor.id),
      prisma.streak.findUnique({ where: { userId: actor.id } }),
      prisma.userMission.findMany({
        where: { userId: actor.id },
        include: { mission: { select: { id: true, title: true, type: true, rewardPoints: true, rewardMerit: true } } },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.attendance.findMany({
        where: { userId: actor.id, ...where },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, status: true, points: true, courseName: true, createdAt: true, rule: { select: { name: true } } },
      }),
      prisma.certificate.findMany({
        where: { userId: actor.id },
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, points: true, verified: true, createdAt: true },
      }),
      prisma.contestation.findMany({
        where: { userId: actor.id },
        orderBy: { createdAt: "desc" },
        select: { id: true, status: true, reason: true, createdAt: true, transaction: { select: { amount: true, type: true, note: true } } },
      }),
      prisma.transaction.findMany({
        where: { userId: actor.id, ...where, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, amount: true, type: true, note: true, source: true, createdAt: true },
      }),
    ]);

    // Attendance stats
    const attendanceStats = attendances.reduce<Record<string, number>>(
      (acc, a) => {
        acc.total++;
        acc[a.status] = (acc[a.status] || 0) + 1;
        return acc;
      },
      { total: 0, PRESENT: 0, LATE_5_10: 0, LATE_11_20: 0, LATE_21_30: 0, ABSENT: 0, JUSTIFIED: 0 }
    );

    // Mission progress
    const missionStats = {
      total: missions.length,
      completed: missions.filter((m) => m.completed).length,
      claimed: missions.filter((m) => m.claimed).length,
      inProgress: missions.filter((m) => !m.completed).length,
    };

    // Contestations
    const contestationStats = contestations.reduce<Record<string, number>>(
      (acc, c) => {
        acc[c.status] = (acc[c.status] || 0) + 1;
        return acc;
      },
      { PENDING: 0, ACCEPTED: 0, REJECTED: 0 }
    );

    return NextResponse.json({
      analytics: {
        user: { id: actor.id, name: actor.name },
        balance,
        transactionBreakdown: breakdown,
        streak: streak
          ? {
              currentStreak: streak.currentStreak,
              longestStreak: streak.longestStreak,
              lastActivityDate: streak.lastActivityDate?.toISOString() ?? null,
              streakType: streak.streakType,
            }
          : null,
        attendance: {
          stats: attendanceStats,
          recent: attendances,
        },
        missions: {
          stats: missionStats,
          list: missions,
        },
        certificates: {
          total: certificates.length,
          verified: certificates.filter((c) => c.verified).length,
          list: certificates,
        },
        contestations: {
          stats: contestationStats,
          list: contestations,
        },
        recentTransactions: recentTx,
      },
    });
  } catch (error) {
    console.error("Student analytics error:", error);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}