import { prisma } from "./prisma";
import { UserLevel } from "@prisma/client";

export interface UserBalance {
  points: number;      // Spendable currency
  meritScore: number;  // Reputation for levels/rankings
  level: UserLevel;
  levelProgress: {
    current: number;
    nextThreshold: number | null;
    progressPercent: number;
  };
}

/**
 * Calculate user's current points balance (spendable currency)
 * Only counts non-contested transactions that are not from merit-only sources
 */
export async function calculatePointsBalance(userId: string): Promise<number> {
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }],
    },
    select: { amount: true, source: true },
  });

  // Points are the sum of all transaction amounts
  // Negative amounts (spending) reduce points, positive increase
  return transactions.reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * Calculate user's merit score (reputation)
 * Merit score only increases, never decreases
 * Only specific transaction sources contribute to merit
 */
export async function calculateMeritScore(userId: string): Promise<number> {
  const [transactions, claimedMissions] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        userId,
        isContested: false,
        source: {
          in: [
            "PRESENCE",
            "PUNCTUALITY",
            "ACADEMIC_RESULT",
            "SCHOOL_ACTIVITY",
            "CERTIFICATE",
            "COMPANY_CHALLENGE",
            "POSITIVE_BEHAVIOR",
            "SERIES_BONUS",
          ],
        },
      },
      select: { amount: true },
    }),
    prisma.userMission.findMany({
      where: { userId, claimed: true },
      include: { mission: { select: { rewardMerit: true } } },
    }),
  ]);

  // Merit score only accumulates positive amounts from merit-earning sources
  const earnedMerit = transactions
    .filter((tx) => tx.amount > 0)
    .reduce((sum, tx) => sum + tx.amount, 0);
  const missionMerit = claimedMissions.reduce((sum, row) => sum + Math.max(0, row.mission.rewardMerit), 0);
  return earnedMerit + missionMerit;
}

/**
 * Determine user level based on merit score
 */
export function calculateUserLevel(meritScore: number): UserLevel {
  if (meritScore >= 5000) return "GOLD";
  if (meritScore >= 1000) return "SILVER";
  return "BRONZE";
}

/**
 * Get level configuration with thresholds
 */
export async function getLevelConfig(level: UserLevel) {
  return prisma.userLevelConfig.findUnique({
    where: { level },
  });
}

/**
 * Calculate level progress for UI
 */
export async function calculateLevelProgress(meritScore: number, level: UserLevel) {
  const configs = await prisma.userLevelConfig.findMany({
    orderBy: { minMeritScore: "asc" },
  });

  const currentConfig = configs.find((c) => c.level === level);
  const nextConfig = configs.find(
    (c) => c.minMeritScore > (currentConfig?.minMeritScore ?? 0)
  );

  if (!currentConfig) {
    return {
      current: meritScore,
      nextThreshold: configs[0]?.minMeritScore ?? 1000,
      progressPercent: 0,
    };
  }

  const minScore = currentConfig.minMeritScore;
  const maxScore = nextConfig?.minMeritScore ?? minScore + 1000;
  const progress = Math.min(
    100,
    Math.max(0, ((meritScore - minScore) / (maxScore - minScore)) * 100)
  );

  return {
    current: meritScore,
    nextThreshold: nextConfig?.minMeritScore ?? null,
    progressPercent: Math.round(progress),
  };
}

/**
 * Get complete user balance (points + merit + level)
 */
export async function getUserBalance(userId: string): Promise<UserBalance> {
  const [points, meritScore] = await Promise.all([
    calculatePointsBalance(userId),
    calculateMeritScore(userId),
  ]);

  const level = calculateUserLevel(meritScore);
  const levelProgress = await calculateLevelProgress(meritScore, level);

  return {
    points,
    meritScore,
    level,
    levelProgress,
  };
}

/**
 * Update user's cached meritScore and level in database
 * Call this after transactions that affect merit
 */
export async function refreshUserMeritCache(userId: string) {
  const meritScore = await calculateMeritScore(userId);
  const level = calculateUserLevel(meritScore);

  await prisma.user.update({
    where: { id: userId },
    data: { meritScore, level },
  });

  return { meritScore, level };
}

/**
 * Check if user can afford a purchase (points only)
 * Accepts either an amount or a productId
 */
export async function canAfford(userId: string, amountOrProductId: number | string): Promise<boolean> {
  let amount: number;

  if (typeof amountOrProductId === "string") {
    // It's a productId, fetch the price
    const product = await prisma.product.findUnique({
      where: { id: amountOrProductId },
      select: { price: true },
    });
    if (!product) return false;
    amount = product.price;
  } else {
    amount = amountOrProductId;
  }

  const points = await calculatePointsBalance(userId);
  return points >= amount;
}

/**
 * Get transaction history split by type
 */
export async function getTransactionBreakdown(userId: string) {
  const transactions = await prisma.transaction.findMany({
    where: { userId, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      amount: true,
      type: true,
      note: true,
      source: true,
      createdAt: true,
    },
  });

  const earned = transactions
    .filter((tx) => tx.amount > 0)
    .reduce((sum, tx) => sum + tx.amount, 0);
  const spent = transactions
    .filter((tx) => tx.amount < 0)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const bySource: Record<string, { count: number; total: number }> = {};
  for (const tx of transactions) {
    if (!bySource[tx.source]) bySource[tx.source] = { count: 0, total: 0 };
    bySource[tx.source].count++;
    bySource[tx.source].total += tx.amount;
  }

  return {
    totalEarned: earned,
    totalSpent: Math.abs(spent),
    netPoints: earned + spent,
    bySource,
    transactions,
  };
}
