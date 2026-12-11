import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

const CRON_SECRET = process.env.CRON_SECRET;

function verifyCronAuth(request: Request) {
  if (!CRON_SECRET) return true;
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${CRON_SECRET}`;
}

export async function GET(request: Request) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = {
    seasonRollover: false,
    leaderboardRecomputed: 0,
    errors: [] as string[],
  };

  try {
    // 1. Check for season rollover (if current active season ended)
    const activeSeason = await prisma.season.findFirst({ where: { isActive: true } });

    if (activeSeason && activeSeason.endDate < new Date()) {
      // Find next season that should start
      const nextSeason = await prisma.season.findFirst({
        where: {
          isActive: false,
          startDate: { lte: new Date() },
          endDate: { gte: new Date() },
        },
        orderBy: { startDate: "asc" },
      });

      if (nextSeason) {
        await prisma.$transaction(async (tx) => {
          await tx.season.update({ where: { id: activeSeason.id }, data: { isActive: false } });
          await tx.season.update({ where: { id: nextSeason.id }, data: { isActive: true } });
        });
        results.seasonRollover = true;
      } else {
        // No next season, just deactivate current
        await prisma.season.update({ where: { id: activeSeason.id }, data: { isActive: false } });
        results.seasonRollover = true;
      }
    }

    // 2. Recompute leaderboard for opted-in students
    const optedIn = await prisma.user.findMany({
      where: { role: "STUDENT", leaderboardOptIn: true },
      select: { id: true },
    });

    const meritSources = ["PRESENCE", "PUNCTUALITY", "ACADEMIC_RESULT", "SCHOOL_ACTIVITY", "CERTIFICATE", "COMPANY_CHALLENGE", "POSITIVE_BEHAVIOR", "SERIES_BONUS"] as const;

    for (const user of optedIn) {
      try {
        const [meritLedger, claimedMissions] = await Promise.all([
          prisma.transaction.aggregate({
            where: { userId: user.id, isContested: false, amount: { gt: 0 }, source: { in: [...meritSources] } },
            _sum: { amount: true },
          }),
          prisma.userMission.findMany({
            where: { userId: user.id, claimed: true },
            include: { mission: { select: { rewardMerit: true } } },
          }),
        ]);

        const meritScore = (meritLedger._sum.amount ?? 0) + claimedMissions.reduce((sum, row) => sum + Math.max(0, row.mission.rewardMerit), 0);
        // Note: We don't update user.meritScore here as it's updated in real-time
        // This is just for verification or could store in a leaderboard snapshot table
        results.leaderboardRecomputed++;
      } catch (error) {
        results.errors.push(`Leaderboard recompute failed for ${user.id}: ${error instanceof Error ? error.message : "unknown"}`);
      }
    }

    return NextResponse.json({ success: true, ...results });
  } catch (error) {
    console.error("Weekly cron error:", error);
    return NextResponse.json({ error: "Cron job failed", details: results.errors }, { status: 500 });
  }
}