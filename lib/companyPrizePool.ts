const tierLimits = {
  "1st": 1000,
  "2nd": 600,
  "3rd": 300,
  participants: 50,
} as const;

export type PrizePool = Record<keyof typeof tierLimits, { points: number; realPrize?: string }>;

export function validatePrizePool(value: unknown): PrizePool | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  if (Object.keys(source).length !== Object.keys(tierLimits).length || Object.keys(source).some((key) => !(key in tierLimits))) return null;

  const result: Partial<PrizePool> = {};
  for (const [tier, maximum] of Object.entries(tierLimits) as Array<[keyof typeof tierLimits, number]>) {
    const prize = source[tier];
    if (!prize || typeof prize !== "object" || Array.isArray(prize)) return null;
    const details = prize as Record<string, unknown>;
    if (Object.keys(details).some((key) => key !== "points" && key !== "realPrize")) return null;
    if (typeof details.points !== "number" || !Number.isSafeInteger(details.points) || details.points < 0 || details.points > maximum) return null;
    if (details.realPrize !== undefined && (typeof details.realPrize !== "string" || details.realPrize.trim().length > 200)) return null;
    const realPrize = typeof details.realPrize === "string" && details.realPrize.trim() ? details.realPrize.trim() : undefined;
    result[tier] = realPrize ? { points: details.points, realPrize } : { points: details.points };
  }
  return result as PrizePool;
}
