import { auth } from "@/lib/auth";
import { calculateMissionProgress } from "@/lib/missions";
import { calculateUserLevel } from "@/lib/meritScore";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const meritSources = ["PRESENCE", "PUNCTUALITY", "ACADEMIC_RESULT", "SCHOOL_ACTIVITY", "CERTIFICATE", "COMPANY_CHALLENGE", "POSITIVE_BEHAVIOR", "SERIES_BONUS"] as const;

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const now = new Date();

  try {
    const result = await prisma.$transaction(async (tx) => {
      const mission = await tx.mission.findFirst({
        where: {
          id, isActive: true,
          OR: [
            { seasonId: null },
            { season: { is: { isActive: true, startDate: { lte: now }, endDate: { gte: now } } } },
          ],
        },
      });
      if (!mission) throw new Error("Mission is not active");
      if (!Number.isSafeInteger(mission.rewardPoints) || mission.rewardPoints < 0 || !Number.isSafeInteger(mission.rewardMerit) || mission.rewardMerit < 0) {
        throw new Error("Mission reward is invalid");
      }
      const progress = await calculateMissionProgress(tx, actor.id, mission.requirements, now);
      if (!progress.complete) throw new Error("Mission is not complete yet");

      const existing = await tx.userMission.findUnique({ where: { userId_missionId: { userId: actor.id, missionId: id } } });
      if (existing?.claimed) throw new Error("Mission reward already claimed");
      const progressData = { current: progress.current, target: progress.target, completed: true, completedAt: now.toISOString() };
      if (existing) {
        const claimed = await tx.userMission.updateMany({ where: { id: existing.id, claimed: false }, data: {
          progress: progressData, completed: true, completedAt: now, claimed: true, claimedAt: now,
        } });
        if (claimed.count !== 1) throw new Error("Mission reward already claimed");
      } else {
        await tx.userMission.create({ data: {
          userId: actor.id, missionId: id, progress: progressData,
          completed: true, completedAt: now, claimed: true, claimedAt: now,
        } });
      }

      if (mission.rewardPoints > 0) await tx.transaction.create({ data: {
        userId: actor.id, amount: mission.rewardPoints, type: "MISSION_REWARD", source: "SERIES_BONUS",
        validationMethod: "SYSTEM_CALCULATED", note: `Mission reward: ${mission.title}`,
        metadata: { missionId: mission.id, rewardMerit: mission.rewardMerit },
      } });
      await createNotification(tx, {
        userId: actor.id,
        type: "MISSION_REWARD",
        title: "Mission completed",
        message: `${mission.title}: ${mission.rewardPoints} points and ${mission.rewardMerit} merit rewarded.`,
        link: "/missions",
        metadata: { missionId: mission.id },
      });

      const [meritLedger, claimedMissions] = await Promise.all([
        tx.transaction.aggregate({ where: { userId: actor.id, isContested: false, amount: { gt: 0 }, source: { in: [...meritSources] } }, _sum: { amount: true } }),
        tx.userMission.findMany({ where: { userId: actor.id, claimed: true }, include: { mission: { select: { rewardMerit: true } } } }),
      ]);
      const meritScore = (meritLedger._sum.amount ?? 0) + claimedMissions.reduce((total, row) => total + Math.max(0, row.mission.rewardMerit), 0);
      const user = await tx.user.update({ where: { id: actor.id }, data: { meritScore, level: calculateUserLevel(meritScore) }, select: { meritScore: true, level: true } });
      return { mission: mission.title, rewardPoints: mission.rewardPoints, rewardMerit: mission.rewardMerit, user };
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not claim mission reward";
    const status = message === "Mission is not active" ? 404 : message === "Mission reward already claimed" ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
