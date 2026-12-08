import { calculateUserLevel } from "@/lib/meritScore";
import { prisma } from "@/lib/prisma";

const meritSources = ["PRESENCE", "PUNCTUALITY", "ACADEMIC_RESULT", "SCHOOL_ACTIVITY", "CERTIFICATE", "COMPANY_CHALLENGE", "POSITIVE_BEHAVIOR", "SERIES_BONUS"] as const;

export async function getOptInLeaderboard(viewerId: string) {
  const optedIn = await prisma.user.findMany({ where: { role: "STUDENT", leaderboardOptIn: true }, select: { id: true, name: true } });
  const ids = optedIn.map((user) => user.id);
  const scores = ids.length ? await prisma.transaction.groupBy({
    by: ["userId"],
    where: { userId: { in: ids }, source: { in: [...meritSources] }, amount: { gt: 0 }, isContested: false },
    _sum: { amount: true },
  }) : [];
  const scoreByUser = new Map(scores.map((row) => [row.userId, row._sum.amount ?? 0]));
  const rows = optedIn.map((user) => ({ id: user.id, name: user.name, meritScore: scoreByUser.get(user.id) ?? 0 }))
    .sort((a, b) => b.meritScore - a.meritScore || a.name.localeCompare(b.name))
    .slice(0, 100);
  let lastScore: number | null = null;
  let lastRank = 0;
  const leaderboard = rows.map((row, index) => {
    if (row.meritScore !== lastScore) { lastRank = index + 1; lastScore = row.meritScore; }
    return { ...row, rank: lastRank, level: calculateUserLevel(row.meritScore) };
  });
  const viewer = await prisma.user.findUnique({ where: { id: viewerId }, select: { leaderboardOptIn: true } });
  return { leaderboard, optIn: viewer?.leaderboardOptIn ?? false };
}
