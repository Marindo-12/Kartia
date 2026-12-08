import { prisma } from "./prisma";
import { RuleHierarchy, RuleEventType, ValidationMethod, TransactionSource } from "@prisma/client";
import { Prisma } from "@prisma/client";

export interface RuleMatchResult {
  rule: {
    id: string;
    name: string;
    points: number;
    eventType: RuleEventType;
    hierarchy: RuleHierarchy;
  };
  points: number;
  metadata?: Record<string, unknown>;
}

export interface AttendanceInput {
  userId: string;
  sessionId: string;
  courseId?: string;
  courseName?: string;
  status: "PRESENT" | "LATE_5_10" | "LATE_11_20" | "LATE_21_30" | "ABSENT" | "JUSTIFIED";
  scannedAt?: Date;
  validatedById?: string;
  metadata?: Record<string, unknown>;
}

type RuleConditions = Prisma.JsonValue | Record<string, unknown> | null;

/**
 * Map attendance status to RuleEventType
 */
function mapStatusToEventType(status: AttendanceInput["status"]): RuleEventType {
  switch (status) {
    case "PRESENT":
      return "PRESENCE_ON_TIME";
    case "LATE_5_10":
      return "LATE_5_10";
    case "LATE_11_20":
      return "LATE_11_20";
    case "LATE_21_30":
      return "LATE_21_30";
    case "ABSENT":
      return "ABSENCE";
    case "JUSTIFIED":
      return "ABSENCE_JUSTIFIED";
    default:
      return "PRESENCE_ON_TIME";
  }
}

/**
 * Find matching rules for an event, ordered by hierarchy priority (most specific first)
 * Hierarchy order: TEACHER_COURSE > DEPARTMENT > ESTABLISHMENT > PLATFORM
 */
export async function findMatchingRules(
  eventType: RuleEventType,
  context: {
    teacherId?: string;
    courseId?: string;
    departmentId?: string;
    establishmentId?: string;
  }
): Promise<Array<{ id: string; name: string; points: number; eventType: RuleEventType; hierarchy: RuleHierarchy; conditions?: RuleConditions; teacherId?: string | null }>> {
  const rules = await prisma.rule.findMany({
    where: {
      eventType,
      isActive: true,
      validFrom: { lte: new Date() },
      OR: [
        { validUntil: null },
        { validUntil: { gte: new Date() } },
      ],
    },
    orderBy: { createdAt: "desc" },
  });

  // Filter rules that match the context
  return rules.filter((rule) => {
    // TEACHER_COURSE: must match teacherId and optionally courseId
    if (rule.hierarchy === "TEACHER_COURSE") {
      if (!context.teacherId || rule.teacherId !== context.teacherId) return false;
      if (rule.courseId && rule.courseId !== context.courseId) return false;
    }
    // DEPARTMENT: must match departmentId
    if (rule.hierarchy === "DEPARTMENT") {
      if (!context.departmentId || rule.departmentId !== context.departmentId) return false;
    }
    // ESTABLISHMENT: must match establishmentId
    if (rule.hierarchy === "ESTABLISHMENT") {
      if (!context.establishmentId || rule.establishmentId !== context.establishmentId) return false;
    }
    // PLATFORM: no context required, applies globally
    return true;
  }).sort((a, b) => {
    const priority: Record<RuleHierarchy, number> = { PLATFORM: 0, ESTABLISHMENT: 1, DEPARTMENT: 2, TEACHER_COURSE: 3 };
    return priority[b.hierarchy] - priority[a.hierarchy]
      || Number(Boolean(b.courseId)) - Number(Boolean(a.courseId))
      || Number(Boolean(b.teacherId)) - Number(Boolean(a.teacherId))
      || Number(Boolean(b.departmentId)) - Number(Boolean(a.departmentId))
      || Number(Boolean(b.establishmentId)) - Number(Boolean(a.establishmentId));
  });
}

/**
 * Check if rule conditions are met
 */
function checkRuleConditions(rule: { conditions?: RuleConditions }, metadata: Record<string, unknown>): boolean {
  if (!rule.conditions) return true;

  // Example conditions:
  // { minGrade: 16, consecutiveDays: 5, minAttendanceRate: 0.8 }
  for (const [key, expectedValue] of Object.entries(rule.conditions)) {
    const actualValue = metadata[key];
    if (actualValue === undefined) return false;

    if (typeof expectedValue === "number" && typeof actualValue === "number") {
      if (actualValue < expectedValue) return false;
    } else if (expectedValue !== actualValue) {
      return false;
    }
  }
  return true;
}

function utcPeriodStarts(now: Date) {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const week = new Date(day);
  const daysSinceMonday = (day.getUTCDay() + 6) % 7;
  week.setUTCDate(week.getUTCDate() - daysSinceMonday);
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return { day, week, month };
}

/** Reserve points against current ledger usage before writing a rule reward. */
async function reserveRuleBudget(
  tx: Prisma.TransactionClient,
  ruleId: string,
  teacherId: string,
  points: number
): Promise<boolean> {
  if (points <= 0) return true;
  const budget = await tx.ruleBudget.findUnique({
    where: { ruleId_teacherId: { ruleId, teacherId } },
  });
  if (!budget) return true;
  const now = new Date();
  const starts = utcPeriodStarts(now);
  const [daily, weekly, monthly] = await Promise.all([
    tx.transaction.aggregate({ where: { ruleId, validatorId: teacherId, amount: { gt: 0 }, createdAt: { gte: starts.day } }, _sum: { amount: true } }),
    tx.transaction.aggregate({ where: { ruleId, validatorId: teacherId, amount: { gt: 0 }, createdAt: { gte: starts.week } }, _sum: { amount: true } }),
    tx.transaction.aggregate({ where: { ruleId, validatorId: teacherId, amount: { gt: 0 }, createdAt: { gte: starts.month } }, _sum: { amount: true } }),
  ]);
  const usedToday = daily._sum.amount ?? 0;
  const usedWeek = weekly._sum.amount ?? 0;
  const usedMonth = monthly._sum.amount ?? 0;
  if (usedToday + points > budget.dailyCap || usedWeek + points > budget.weeklyCap || usedMonth + points > budget.monthlyCap) return false;

  // The version check serializes reservations for this rule and teacher. The caller
  // writes the reward in this same Serializable transaction, so concurrent grants
  // cannot both spend the same remaining budget.
  const reservation = await tx.ruleBudget.updateMany({
    where: { id: budget.id, updatedAt: budget.updatedAt },
    data: { usedToday: usedToday + points, usedWeek: usedWeek + points, usedMonth: usedMonth + points, lastReset: now },
  });
  return reservation.count === 1;
}

async function createRuleTransaction(
  rule: { id: string; points: number; hierarchy: RuleHierarchy; teacherId?: string | null },
  data: Prisma.TransactionUncheckedCreateInput,
) {
  return runSerializable(async (tx) => {
    if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId) {
      const allowed = await reserveRuleBudget(tx, rule.id, rule.teacherId, rule.points);
      if (!allowed) return null;
    }
    return tx.transaction.create({ data });
  });
}

async function createAcademicRuleTransaction(
  rule: { id: string; points: number; hierarchy: RuleHierarchy; teacherId?: string | null },
  data: Prisma.TransactionUncheckedCreateInput,
  gradeEntryKey: string,
) {
  return runSerializable(async (tx) => {
    const existing = await tx.transaction.findFirst({
      where: { userId: data.userId as string, source: "ACADEMIC_RESULT", note: { startsWith: `[grade:${gradeEntryKey}]` } },
      select: { id: true },
    });
    if (existing) return { status: "duplicate" as const };
    if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId &&
        !(await reserveRuleBudget(tx, rule.id, rule.teacherId, rule.points))) {
      return { status: "capped" as const };
    }
    const transaction = await tx.transaction.create({ data });
    return { status: "created" as const, transaction };
  });
}

async function runSerializable<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(operation, { isolationLevel: "Serializable" });
    } catch (error) {
      const isSerializationConflict = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";
      if (!isSerializationConflict || attempt >= 2) throw error;
    }
  }
}

/**
 * Process attendance and award points based on rules
 */
export async function processAttendance(input: AttendanceInput): Promise<{
  attendance: { id: string; points: number; status: string };
  transactions: Array<{ id: string; amount: number; source: TransactionSource }>;
}> {
  const eventType = mapStatusToEventType(input.status);
  const rules = await findMatchingRules(eventType, {
    teacherId: input.validatedById,
    courseId: input.courseId,
  });
  return runSerializable(async (tx) => {
    let appliedRule: string | undefined;
    let totalPoints = 0;
    const transactions: Array<{ id: string; amount: number; source: TransactionSource }> = [];
    for (const rule of rules) {
      if (!checkRuleConditions(rule, input.metadata || {})) continue;
      if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId &&
          !(await reserveRuleBudget(tx, rule.id, rule.teacherId, rule.points))) continue;

      const reward = await tx.transaction.create({ data: {
        userId: input.userId,
        amount: rule.points,
        type: eventType,
        note: `Auto: ${rule.name} (${input.status})`,
        source: eventType as TransactionSource,
        validatorId: input.validatedById,
        validationMethod: "AUTO_SCAN",
        ruleId: rule.id,
        metadata: {
          ...input.metadata,
          sessionId: input.sessionId,
          courseId: input.courseId,
          courseName: input.courseName,
          ruleName: rule.name,
          ruleHierarchy: rule.hierarchy,
        },
      } });
      transactions.push({ id: reward.id, amount: reward.amount, source: reward.source });
      totalPoints = rule.points;
      appliedRule = rule.id;
      break;
    }

    const attendance = await tx.attendance.create({ data: {
      userId: input.userId,
      sessionId: input.sessionId,
      courseId: input.courseId,
      courseName: input.courseName,
      status: input.status,
      points: totalPoints,
      scannedAt: input.scannedAt || new Date(),
      validatedById: input.validatedById,
      metadata: { ...input.metadata, appliedRules: appliedRule ? [appliedRule] : [], ruleCount: appliedRule ? 1 : 0 },
    } });
    return { attendance, transactions };
  });
}

/**
 * Process academic result and award points
 */
export async function processAcademicResult(params: {
  userId: string;
  courseId: string;
  courseName: string;
  grade: number; // 0-20
  maxGrade: number;
  teacherId: string;
  metadata?: Record<string, unknown>;
}): Promise<{
  transactions: Array<{ id: string; amount: number; source: TransactionSource }>;
  duplicate?: boolean;
}> {
  let eventType: RuleEventType;
  if (params.grade === params.maxGrade) {
    eventType = "GRADE_EXCELLENT";
  } else if (params.grade >= params.maxGrade * 0.85) {
    eventType = "GRADE_GOOD";
  } else if (params.grade >= params.maxGrade * 0.6) {
    // Could add IMPROVEMENT logic here
    return { transactions: [] };
  } else {
    return { transactions: [] };
  }

  const rules = await findMatchingRules(eventType, {
    teacherId: params.teacherId,
    courseId: params.courseId,
  });

  const transactions: Array<{ id: string; amount: number; source: TransactionSource }> = [];

  for (const rule of rules) {
    if (!checkRuleConditions(rule, { grade: params.grade, ...params.metadata })) continue;
    const gradeEntryKey = `${params.userId}:${params.courseId}`;
    const result = await createAcademicRuleTransaction(rule, {
        userId: params.userId,
        amount: rule.points,
        type: eventType,
        note: `[grade:${gradeEntryKey}] Auto: ${rule.name} - ${params.courseName} (${params.grade}/${params.maxGrade})`,
        source: "ACADEMIC_RESULT",
        validatorId: params.teacherId,
        validationMethod: "AUTO_SCAN",
        ruleId: rule.id,
        metadata: {
          ...params.metadata,
          courseId: params.courseId,
          courseName: params.courseName,
          grade: params.grade,
          maxGrade: params.maxGrade,
          ruleName: rule.name,
        },
    }, gradeEntryKey);
    if (result.status === "duplicate") return { transactions: [], duplicate: true };
    if (result.status === "capped") continue;

    transactions.push({
      id: result.transaction.id,
      amount: result.transaction.amount,
      source: result.transaction.source,
    });

    break; // Only most specific rule
  }

  return { transactions };
}

/**
 * Process school activity (project, hackathon, club, volunteering, etc.)
 */
export async function processSchoolActivity(params: {
  userId: string;
  eventType: RuleEventType;
  title: string;
  description?: string;
  validatorId?: string;
  metadata?: Record<string, unknown>;
}): Promise<{
  transactions: Array<{ id: string; amount: number; source: TransactionSource }>;
}> {
  const transactionSource: TransactionSource = params.eventType === "POSITIVE_BEHAVIOR"
    ? "POSITIVE_BEHAVIOR"
    : params.eventType === "SERIES_BONUS"
      ? "SERIES_BONUS"
      : "SCHOOL_ACTIVITY";
  const rules = await findMatchingRules(params.eventType, {
    teacherId: params.validatorId,
  });

  const transactions: Array<{ id: string; amount: number; source: TransactionSource }> = [];

  for (const rule of rules) {
    if (!checkRuleConditions(rule, params.metadata || {})) continue;
    const tx = await createRuleTransaction(rule, {
        userId: params.userId,
        amount: rule.points,
        type: params.eventType,
        note: `Auto: ${rule.name} - ${params.title}`,
        source: transactionSource,
        validatorId: params.validatorId,
        validationMethod: "AUTO_SCAN",
        ruleId: rule.id,
        metadata: {
          ...params.metadata,
          activityTitle: params.title,
          activityDescription: params.description,
          ruleName: rule.name,
        },
    });
    if (!tx) continue;

    transactions.push({
      id: tx.id,
      amount: tx.amount,
      source: tx.source,
    });

    break;
  }

  return { transactions };
}

/**
 * Process series bonus (consecutive days, streaks)
 */
export async function processSeriesBonus(params: {
  userId: string;
  streakType: "ATTENDANCE" | "LOGIN" | "ACTIVITY";
  streakCount: number;
  validatorId?: string;
}): Promise<{
  transactions: Array<{ id: string; amount: number; source: TransactionSource }>;
}> {
  // Check for series bonus rules at different thresholds
  const rules = await findMatchingRules("SERIES_BONUS", {
    teacherId: params.validatorId,
  });

  const transactions: Array<{ id: string; amount: number; source: TransactionSource }> = [];

  for (const rule of rules) {
    const conditions = rule.conditions as Record<string, unknown> | null;
    const minStreak = (conditions?.minStreak as number) || 1;
    if (params.streakCount >= minStreak) {
      const tx = await createRuleTransaction(rule, {
          userId: params.userId,
          amount: rule.points,
          type: "SERIES_BONUS",
          note: `Series bonus: ${params.streakType} streak of ${params.streakCount} days`,
          source: "SERIES_BONUS",
          validatorId: params.validatorId,
          validationMethod: "SYSTEM_CALCULATED",
          ruleId: rule.id,
          metadata: {
            streakType: params.streakType,
            streakCount: params.streakCount,
            ruleName: rule.name,
          },
      });
      if (!tx) continue;

      transactions.push({
        id: tx.id,
        amount: tx.amount,
        source: tx.source,
      });

      break;
    }
  }

  return { transactions };
}

/**
 * Get all active rules for a teacher (for UI)
 */
export async function getTeacherRules(teacherId: string) {
  const rules = await prisma.rule.findMany({
    where: {
      OR: [
        { teacherId },
        { hierarchy: "PLATFORM" },
        { hierarchy: "ESTABLISHMENT" },
        { hierarchy: "DEPARTMENT" },
      ],
      isActive: true,
    },
    include: {
      budgets: { where: { teacherId } },
    },
    orderBy: [
      { hierarchy: "desc" },
      { eventType: "asc" },
      { createdAt: "desc" },
    ],
  });
  const ruleIds = rules.map((rule) => rule.id);
  if (!teacherId || ruleIds.length === 0) return rules;

  const starts = utcPeriodStarts(new Date());
  const [daily, weekly, monthly] = await Promise.all([
    prisma.transaction.groupBy({ by: ["ruleId"], where: { ruleId: { in: ruleIds }, validatorId: teacherId, amount: { gt: 0 }, createdAt: { gte: starts.day } }, _sum: { amount: true } }),
    prisma.transaction.groupBy({ by: ["ruleId"], where: { ruleId: { in: ruleIds }, validatorId: teacherId, amount: { gt: 0 }, createdAt: { gte: starts.week } }, _sum: { amount: true } }),
    prisma.transaction.groupBy({ by: ["ruleId"], where: { ruleId: { in: ruleIds }, validatorId: teacherId, amount: { gt: 0 }, createdAt: { gte: starts.month } }, _sum: { amount: true } }),
  ]);
  const toMap = (rows: typeof daily) => new Map(rows.filter((row) => row.ruleId).map((row) => [row.ruleId as string, row._sum.amount ?? 0]));
  const dailyMap = toMap(daily);
  const weeklyMap = toMap(weekly);
  const monthlyMap = toMap(monthly);
  return rules.map((rule) => ({
    ...rule,
    budgets: rule.budgets.map((budget) => ({
      ...budget,
      usedToday: dailyMap.get(rule.id) ?? 0,
      usedWeek: weeklyMap.get(rule.id) ?? 0,
      usedMonth: monthlyMap.get(rule.id) ?? 0,
    })),
  }));
}

/**
 * Create a new rule with budget
 */
export async function createRule(params: {
  name: string;
  description?: string;
  eventType: RuleEventType;
  hierarchy: RuleHierarchy;
  establishmentId?: string;
  departmentId?: string;
  teacherId?: string;
  courseId?: string;
  points: number;
  conditions?: Record<string, unknown>;
  validUntil?: Date;
  createdById: string;
  dailyCap?: number;
  weeklyCap?: number;
  monthlyCap?: number;
}) {
  return prisma.$transaction(async (tx) => {
    const rule = await tx.rule.create({
      data: {
        name: params.name,
        description: params.description,
        eventType: params.eventType,
        hierarchy: params.hierarchy,
        establishmentId: params.establishmentId,
        departmentId: params.departmentId,
        teacherId: params.teacherId,
        courseId: params.courseId,
        points: params.points,
        conditions: params.conditions as Prisma.InputJsonValue | undefined,
        validUntil: params.validUntil,
        createdById: params.createdById,
      },
    });

    // Create budget if teacher rule and caps provided
    if (params.hierarchy === "TEACHER_COURSE" && params.teacherId &&
        (params.dailyCap !== undefined || params.weeklyCap !== undefined || params.monthlyCap !== undefined)) {
      await tx.ruleBudget.create({
        data: {
          ruleId: rule.id,
          teacherId: params.teacherId,
          dailyCap: params.dailyCap ?? 500,
          weeklyCap: params.weeklyCap ?? 2000,
          monthlyCap: params.monthlyCap ?? 5000,
        },
      });
    }

    return rule;
  });
}
