import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type MissionRequirement = { type?: unknown; count?: unknown; period?: unknown; status?: unknown };

function windowStart(period: unknown, now: Date) {
  const start = new Date(now);
  if (period === "WEEK") start.setDate(start.getDate() - 7);
  else if (period === "MONTH") start.setDate(start.getDate() - 30);
  else if (period === "YEAR") start.setFullYear(start.getFullYear() - 1);
  else return null;
  return start;
}

export function dayKey(date: Date) {
  return `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
}

export function previousSchoolDay(date: Date) {
  const previous = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - 1));
  while (previous.getUTCDay() === 0 || previous.getUTCDay() === 6) previous.setUTCDate(previous.getUTCDate() - 1);
  return previous;
}

export function attendanceStreak(dates: Date[], now = new Date()) {
  const unique = [...new Map(dates.map((date) => [dayKey(date), date])).values()].sort((a, b) => a.getTime() - b.getTime());
  if (!unique.length) return 0;
  const latest = unique[unique.length - 1];
  const latestIsActive = dayKey(latest) === dayKey(now) ||
    dayKey(latest) === dayKey(previousSchoolDay(now));
  if (!latestIsActive) return 0;

  let current = 1;
  for (let index = unique.length - 1; index > 0; index--) {
    const expected = previousSchoolDay(unique[index]);
    if (dayKey(expected) === dayKey(unique[index - 1])) current++;
    else break;
  }
  return current;
}

export async function calculateMissionProgress(
  db: Prisma.TransactionClient | typeof import("@/lib/prisma").prisma,
  userId: string,
  requirementsValue: Prisma.JsonValue,
  now = new Date(),
) {
  const requirements = requirementsValue as MissionRequirement;
  const target = typeof requirements.count === "number" && Number.isFinite(requirements.count) ? Math.max(1, Math.floor(requirements.count)) : 1;
  const start = windowStart(requirements.period, now);

  if (requirements.type === "ATTENDANCE" || requirements.type === "STREAK") {
    const rows = await db.attendance.findMany({
      where: {
        userId,
        status: requirements.type === "STREAK" ? { in: ["PRESENT", "LATE_5_10", "LATE_11_20", "LATE_21_30"] } : typeof requirements.status === "string" ? requirements.status : "PRESENT",
        ...(requirements.type === "ATTENDANCE" && start ? { createdAt: { gte: start } } : {}),
        ...(requirements.type === "STREAK" ? { createdAt: { gte: new Date(now.getTime() - 370 * 24 * 60 * 60 * 1000) } } : {}),
      },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
      take: 5000,
    });
    const dates = rows.map((row) => row.createdAt);
    const current = requirements.type === "STREAK" ? attendanceStreak(dates) : new Set(dates.map(dayKey)).size;
    return { current: Math.min(current, target), target, complete: current >= target };
  }

  if (requirements.type === "PROJECT_COMPLETED") {
    const current = await db.transaction.count({
      where: {
        userId, source: "SCHOOL_ACTIVITY", type: "PROJECT_COMPLETED", amount: { gt: 0 }, isContested: false,
        ...(start ? { createdAt: { gte: start } } : {}),
      },
    });
    return { current: Math.min(current, target), target, complete: current >= target };
  }

  return { current: 0, target, complete: false };
}

export async function getStudentMissions(userId: string, now = new Date()) {
  const missions = await prisma.mission.findMany({
    where: {
      isActive: true,
      OR: [
        { seasonId: null },
        { season: { is: { isActive: true, startDate: { lte: now }, endDate: { gte: now } } } },
      ],
    },
    include: {
      season: { select: { name: true, startDate: true, endDate: true } },
      userMissions: { where: { userId }, select: { completed: true, claimed: true, progress: true, claimedAt: true } },
    },
    orderBy: [{ type: "asc" }, { createdAt: "asc" }],
  });
  return Promise.all(missions.map(async (mission) => {
    const progress = await calculateMissionProgress(prisma, userId, mission.requirements, now);
    const userMission = mission.userMissions[0];
    return {
      id: mission.id, title: mission.title, description: mission.description, type: mission.type,
      requirements: mission.requirements, rewardPoints: mission.rewardPoints, rewardMerit: mission.rewardMerit,
      season: mission.season, progress, completed: progress.complete,
      claimed: Boolean(userMission?.claimed), claimedAt: userMission?.claimedAt ?? null,
    };
  }));
}
