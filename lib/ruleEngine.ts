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
    orderBy: [
      // Most specific hierarchy first
      { hierarchy: "asc" }, // TEACHER_COURSE=3, DEPARTMENT=2, ESTABLISHMENT=1, PLATFORM=0
      // Then by teacher/course/department/establishment specificity
      { teacherId: "desc" },
      { courseId: "desc" },
      { departmentId: "desc" },
      { establishmentId: "desc" },
    ],
  });

  // Filter rules that match the context
  return rules.filter((rule) => {
    // TEACHER_COURSE: must match teacherId and optionally courseId
    if (rule.hierarchy === "TEACHER_COURSE") {
      if (context.teacherId && rule.teacherId !== context.teacherId) return false;
      if (context.courseId && rule.courseId && rule.courseId !== context.courseId) return false;
    }
    // DEPARTMENT: must match departmentId
    if (rule.hierarchy === "DEPARTMENT") {
      if (context.departmentId && rule.departmentId !== context.departmentId) return false;
    }
    // ESTABLISHMENT: must match establishmentId
    if (rule.hierarchy === "ESTABLISHMENT") {
      if (context.establishmentId && rule.establishmentId !== context.establishmentId) return false;
    }
    // PLATFORM: no context required, applies globally
    return true;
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

/**
 * Check teacher's budget for a rule
 */
export async function checkRuleBudget(
  ruleId: string,
  teacherId: string,
  points: number
): Promise<{ allowed: boolean; reason?: string }> {
  const budget = await prisma.ruleBudget.findUnique({
    where: { ruleId_teacherId: { ruleId, teacherId } },
  });

  if (!budget) {
    // No budget set = unlimited
    return { allowed: true };
  }

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Reset counters if needed
  if (budget.lastReset < startOfDay) {
    await prisma.ruleBudget.update({
      where: { id: budget.id },
      data: {
        usedToday: 0,
        usedWeek: budget.lastReset < startOfWeek ? 0 : budget.usedWeek,
        usedMonth: budget.lastReset < startOfMonth ? 0 : budget.usedMonth,
        lastReset: now,
      },
    });
    // Re-fetch after reset
    const updatedBudget = await prisma.ruleBudget.findUnique({ where: { id: budget.id } });
    if (updatedBudget) {
      return checkRuleBudget(ruleId, teacherId, points);
    }
  }

  const newDaily = (budget.usedToday || 0) + points;
  const newWeekly = (budget.usedWeek || 0) + points;
  const newMonthly = (budget.usedMonth || 0) + points;

  if (newDaily > budget.dailyCap) {
    return { allowed: false, reason: `Daily cap exceeded (${budget.dailyCap} pts)` };
  }
  if (newWeekly > budget.weeklyCap) {
    return { allowed: false, reason: `Weekly cap exceeded (${budget.weeklyCap} pts)` };
  }
  if (newMonthly > budget.monthlyCap) {
    return { allowed: false, reason: `Monthly cap exceeded (${budget.monthlyCap} pts)` };
  }

  return { allowed: true };
}

/**
 * Increment teacher's budget usage
 */
export async function incrementRuleBudget(
  ruleId: string,
  teacherId: string,
  points: number
): Promise<void> {
  await prisma.ruleBudget.update({
    where: { ruleId_teacherId: { ruleId, teacherId } },
    data: {
      usedToday: { increment: points },
      usedWeek: { increment: points },
      usedMonth: { increment: points },
    },
  });
}

/**
 * Process attendance and award points based on rules
 */
export async function processAttendance(input: AttendanceInput): Promise<{
  attendance: { id: string; points: number; status: string };
  transactions: Array<{ id: string; amount: number; source: TransactionSource }>;
}> {
  const eventType = mapStatusToEventType(input.status);

  // Find matching rules (teacher/course context)
  const rules = await findMatchingRules(eventType, {
    teacherId: input.validatedById,
    courseId: input.courseId,
  });

  let totalPoints = 0;
  const appliedRules: string[] = [];
  const transactions: Array<{ id: string; amount: number; source: TransactionSource }> = [];

  // Apply the most specific matching rule
  for (const rule of rules) {
    // Check conditions
    if (!checkRuleConditions(rule, input.metadata || {})) continue;

    // Check budget if teacher rule
    if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId) {
      const budgetCheck = await checkRuleBudget(rule.id, rule.teacherId, rule.points);
      if (!budgetCheck.allowed) {
        console.log(`Budget exceeded for rule ${rule.id}: ${budgetCheck.reason}`);
        continue;
      }
    }

    // Create transaction for this rule
    const tx = await prisma.transaction.create({
      data: {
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
      },
    });

    transactions.push({
      id: tx.id,
      amount: tx.amount,
      source: tx.source,
    });

    // Increment budget
    if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId) {
      await incrementRuleBudget(rule.id, rule.teacherId, rule.points);
    }

    totalPoints += rule.points;
    appliedRules.push(rule.id);

    // Only apply the most specific matching rule (first match)
    break;
  }

  // Create attendance record
  const attendance = await prisma.attendance.create({
    data: {
      userId: input.userId,
      sessionId: input.sessionId,
      courseId: input.courseId,
      courseName: input.courseName,
      status: input.status,
      points: totalPoints,
      scannedAt: input.scannedAt || new Date(),
      validatedById: input.validatedById,
      metadata: {
        ...input.metadata,
        appliedRules,
        ruleCount: appliedRules.length,
      },
    },
  });

  return { attendance, transactions };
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

    if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId) {
      const budgetCheck = await checkRuleBudget(rule.id, rule.teacherId, rule.points);
      if (!budgetCheck.allowed) continue;
    }

    const tx = await prisma.transaction.create({
      data: {
        userId: params.userId,
        amount: rule.points,
        type: eventType,
        note: `Auto: ${rule.name} - ${params.courseName} (${params.grade}/${params.maxGrade})`,
        source: eventType as TransactionSource,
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
      },
    });

    transactions.push({
      id: tx.id,
      amount: tx.amount,
      source: tx.source,
    });

    if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId) {
      await incrementRuleBudget(rule.id, rule.teacherId, rule.points);
    }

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

    if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId) {
      const budgetCheck = await checkRuleBudget(rule.id, rule.teacherId, rule.points);
      if (!budgetCheck.allowed) continue;
    }

    const tx = await prisma.transaction.create({
      data: {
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
      },
    });

    transactions.push({
      id: tx.id,
      amount: tx.amount,
      source: tx.source,
    });

    if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId) {
      await incrementRuleBudget(rule.id, rule.teacherId, rule.points);
    }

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
      if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId) {
        const budgetCheck = await checkRuleBudget(rule.id, rule.teacherId, rule.points);
        if (!budgetCheck.allowed) continue;
      }

      const tx = await prisma.transaction.create({
        data: {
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
        },
      });

      transactions.push({
        id: tx.id,
        amount: tx.amount,
        source: tx.source,
      });

      if (rule.hierarchy === "TEACHER_COURSE" && rule.teacherId) {
        await incrementRuleBudget(rule.id, rule.teacherId, rule.points);
      }

      break;
    }
  }

  return { transactions };
}

/**
 * Get all active rules for a teacher (for UI)
 */
export async function getTeacherRules(teacherId: string) {
  return prisma.rule.findMany({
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
        (params.dailyCap || params.weeklyCap || params.monthlyCap)) {
      await tx.ruleBudget.create({
        data: {
          ruleId: rule.id,
          teacherId: params.teacherId,
          dailyCap: params.dailyCap || 500,
          weeklyCap: params.weeklyCap || 2000,
          monthlyCap: params.monthlyCap || 5000,
        },
      });
    }

    return rule;
  });
}
