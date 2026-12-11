import { prisma } from "@/lib/prisma";
import { calculateMissionProgress, attendanceStreak, dayKey, previousSchoolDay } from "@/lib/missions";
import { calculateMeritScore, calculateUserLevel, refreshUserMeritCache } from "@/lib/meritScore";
import { calculatePointsBalance } from "@/lib/meritScore";
import { NextResponse } from "next/server";

const CRON_SECRET = process.env.CRON_SECRET;

function verifyCronAuth(request: Request) {
  if (!CRON_SECRET) return true; // Allow if not configured (dev)
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${CRON_SECRET}`;
}

export async function GET(request: Request) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = {
    streakUpdates: 0,
    expiredHandshakes: 0,
    missionCompletions: 0,
    meritCacheRefreshes: 0,
    errors: [] as string[],
  };

  try {
    // 1. Update streaks for all students
    const students = await prisma.user.findMany({
      where: { role: "STUDENT" },
      select: { id: true },
    });

    for (const student of students) {
      try {
        const attendances = await prisma.attendance.findMany({
          where: {
            userId: student.id,
            status: { in: ["PRESENT", "LATE_5_10", "LATE_11_20", "LATE_21_30"] },
          },
          select: { createdAt: true },
          orderBy: { createdAt: "asc" },
        });

        const attendanceDates = attendances.map((a) => a.createdAt);
        const currentStreak = attendanceStreak(attendanceDates);
        const longestStreak = Math.max(
          currentStreak,
          await prisma.streak.findUnique({ where: { userId: student.id }, select: { longestStreak: true } }).then(s => s?.longestStreak ?? 0)
        );

        const lastAttendance = attendances[attendances.length - 1];
        const lastActivityDate = lastAttendance?.createdAt ?? null;

        await prisma.streak.upsert({
          where: { userId: student.id },
          update: { currentStreak, longestStreak, lastActivityDate, updatedAt: new Date() },
          create: { userId: student.id, currentStreak, longestStreak, lastActivityDate, streakType: "ATTENDANCE" },
        });
        results.streakUpdates++;
      } catch (error) {
        results.errors.push(`Streak update failed for ${student.id}: ${error instanceof Error ? error.message : "unknown"}`);
      }
    }

    // 2. Clean up expired NFC handshakes
    const expiredHandshakes = await prisma.nFCHandshake.findMany({
      where: { status: "PENDING", expiresAt: { lt: new Date() } },
      select: { id: true, orderId: true },
    });

    for (const hs of expiredHandshakes) {
      try {
        await prisma.$transaction(async (tx) => {
          await tx.nFCHandshake.update({ where: { id: hs.id }, data: { status: "EXPIRED" } });
          if (hs.orderId) {
            await tx.order.updateMany({
              where: { id: hs.orderId, nfcHandshakeId: hs.id },
              data: { deliveryStatus: "PENDING", nfcHandshakeId: null },
            });
          }
        });
        results.expiredHandshakes++;
      } catch (error) {
        results.errors.push(`Handshake cleanup failed for ${hs.id}: ${error instanceof Error ? error.message : "unknown"}`);
      }
    }

    // 3. Auto-complete missions that are now complete
    const activeMissions = await prisma.mission.findMany({
      where: { isActive: true },
      include: { season: true },
    });

    for (const mission of activeMissions) {
      // Check if mission is in active season
      if (mission.seasonId) {
        const season = await prisma.season.findUnique({ where: { id: mission.seasonId } });
        if (!season || !season.isActive || season.endDate < new Date()) continue;
      }

      // Find students who haven't completed this mission yet
      const incompleteMissions = await prisma.userMission.findMany({
        where: { missionId: mission.id, completed: false },
        select: { userId: true, id: true },
      });

      for (const um of incompleteMissions) {
        try {
          const progress = await calculateMissionProgress(prisma, um.userId, mission.requirements, new Date());
          if (progress.complete) {
            await prisma.$transaction(async (tx) => {
              await tx.userMission.update({
                where: { id: um.id },
                data: {
                  progress: { current: progress.current, target: progress.target, completed: true, completedAt: new Date().toISOString() },
                  completed: true,
                  completedAt: new Date(),
                },
              });

              if (mission.rewardPoints > 0) {
                await tx.transaction.create({
                  data: {
                    userId: um.userId,
                    amount: mission.rewardPoints,
                    type: "MISSION_REWARD",
                    source: "SERIES_BONUS",
                    validationMethod: "SYSTEM_CALCULATED",
                    note: `Auto-completed mission: ${mission.title}`,
                    metadata: { missionId: mission.id, rewardMerit: mission.rewardMerit },
                  },
                });
              }
            });
            results.missionCompletions++;
          }
        } catch (error) {
          results.errors.push(`Mission completion failed for ${um.userId}: ${error instanceof Error ? error.message : "unknown"}`);
        }
      }
    }

    // 4. Refresh merit cache for users with recent transactions
    const recentTxUsers = await prisma.transaction.findMany({
      where: {
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        isContested: false,
        amount: { gt: 0 },
        source: { in: ["PRESENCE", "PUNCTUALITY", "ACADEMIC_RESULT", "SCHOOL_ACTIVITY", "CERTIFICATE", "COMPANY_CHALLENGE", "POSITIVE_BEHAVIOR", "SERIES_BONUS"] },
      },
      select: { userId: true },
      distinct: ["userId"],
    });

    for (const { userId } of recentTxUsers) {
      try {
        await refreshUserMeritCache(userId);
        results.meritCacheRefreshes++;
      } catch (error) {
        results.errors.push(`Merit refresh failed for ${userId}: ${error instanceof Error ? error.message : "unknown"}`);
      }
    }

    return NextResponse.json({ success: true, ...results });
  } catch (error) {
    console.error("Daily cron error:", error);
    return NextResponse.json({ error: "Cron job failed", details: results.errors }, { status: 500 });
  }
}