import { z } from "zod";
import { Role, TransactionSource, ValidationMethod, UserLevel, RuleHierarchy, RuleEventType } from "@prisma/client";
import { NextResponse } from "next/server";

// Use z.nativeEnum for Prisma enums (works with Zod v4)
const RoleEnum = z.nativeEnum(Role);
const TransactionSourceEnum = z.nativeEnum(TransactionSource);
const ValidationMethodEnum = z.nativeEnum(ValidationMethod);
const UserLevelEnum = z.nativeEnum(UserLevel);
const RuleHierarchyEnum = z.nativeEnum(RuleHierarchy);
const RuleEventTypeEnum = z.nativeEnum(RuleEventType);

// Helper to create enum schema from string array - Zod v4 accepts array as first argument
function createEnumSchema<T extends readonly string[]>(values: T) {
  return z.enum(values) as any;
}

// Auth
export const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = loginSchema.extend({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  role: RoleEnum.default("STUDENT"),
});

// User
export const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  schoolLevel: z.string().optional(),
  birthDate: z.string().datetime().optional().nullable(),
  companyProfileConsent: z.boolean().optional(),
  leaderboardOptIn: z.boolean().optional(),
});

// Card
export const createCardSchema = z.object({
  uid: z.string().min(1).max(200),
  userId: z.string().cuid(),
  design: z.string().max(10).optional(),
});

export const blockCardSchema = z.object({
  blocked: z.boolean(),
});

export const replacementRequestSchema = z.object({
  cardId: z.string().cuid(),
  reason: z.string().max(500).optional(),
});

// Transaction
export const createTransactionSchema = z.object({
  userId: z.string().cuid(),
  amount: z.number().int(),
  type: z.string().min(1).max(80),
  note: z.string().max(500).optional(),
  source: TransactionSourceEnum,
  validatorId: z.string().cuid().optional(),
  validationMethod: ValidationMethodEnum.default("ADMIN_MANUAL"),
  ruleId: z.string().cuid().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// Rule
export const createRuleSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  eventType: RuleEventTypeEnum,
  hierarchy: RuleHierarchyEnum.default("TEACHER_COURSE"),
  establishmentId: z.string().cuid().optional(),
  departmentId: z.string().cuid().optional(),
  teacherId: z.string().cuid().optional(),
  courseId: z.string().max(120).optional(),
  points: z.number().int(),
  conditions: z.record(z.string(), z.unknown()).optional(),
  validUntil: z.string().datetime().optional().nullable(),
  dailyCap: z.number().int().min(0).max(1_000_000).optional(),
  weeklyCap: z.number().int().min(0).max(1_000_000).optional(),
  monthlyCap: z.number().int().min(0).max(1_000_000).optional(),
});

export const updateRuleSchema = createRuleSchema.partial();

// Attendance
export const attendanceScanSchema = z.object({
  cardUid: z.string().min(1).max(200),
  sessionId: z.string().min(1).max(120),
  courseId: z.string().max(120).optional(),
  courseName: z.string().max(200).optional(),
  status: createEnumSchema(["PRESENT", "LATE_5_10", "LATE_11_20", "LATE_21_30", "ABSENT", "JUSTIFIED"] as const),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// Academic Result
export const academicResultSchema = z.object({
  userId: z.string().cuid(),
  courseId: z.string().min(1).max(120),
  courseName: z.string().min(1).max(200),
  grade: z.number().int().min(0),
  maxGrade: z.number().int().min(1),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// Certificate
export const createCertificateSchema = z.object({
  title: z.string().min(1).max(200),
  fileUrl: z.string().url("Invalid file URL"),
  points: z.number().int().min(0).max(100),
  userId: z.string().cuid().optional(), // Admin/teacher only
  verified: z.boolean().default(false),
  issuedBy: z.string().optional(),
  issuerId: z.string().cuid().optional(),
  templateId: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// Company Event
export const createCompanyEventSchema = z.object({
  companyId: z.string().cuid(),
  title: z.string().min(1).max(140),
  description: z.string().min(1).max(5000),
  eventType: createEnumSchema(["HACKATHON", "CHALLENGE", "QUIZ", "PROJECT_CONTEST", "WORKSHOP"] as const),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  maxParticipants: z.number().int().min(1).max(500).optional(),
  targetAudience: createEnumSchema(["ALL", "UNIVERSITY", "HIGH_SCHOOL"] as const).default("ALL"),
  budgetMAD: z.number().int().min(0),
  prizePool: z.record(z.string(), z.object({
    points: z.number().int().min(0),
    realPrize: z.string().max(200).optional(),
  })).optional(),
});

// Job Offer
export const createJobOfferSchema = z.object({
  companyId: z.string().cuid(),
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  type: createEnumSchema(["INTERNSHIP", "FULL_TIME", "PART_TIME", "APPRENTICESHIP"] as const),
  location: z.string().max(200).optional(),
  remote: z.boolean().default(false),
  salaryMin: z.number().int().min(0).optional(),
  salaryMax: z.number().int().min(0).optional(),
  requirements: z.string().max(2000).optional(),
  applicationDeadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
});

// Product
export const createProductSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
  price: z.number().int().min(1),
  stock: z.number().int().min(0),
  category: createEnumSchema(["BOOKS", "CREATIONS", "SERVICES", "TICKETS", "OTHER"] as const),
  isStudentListing: z.boolean().default(false),
  commissionRate: z.number().min(0).max(1).default(0.05),
  images: z.array(z.string().url()).default([]),
});

// Order / NFC Handshake
export const initiateHandshakeSchema = z.object({
  action: z.literal("initiate"),
  orderId: z.string().cuid(),
});

export const completeHandshakeSchema = z.object({
  action: z.literal("complete"),
  orderId: z.string().cuid(),
  buyerCardUid: z.string().min(1).max(200),
  sellerCardUid: z.string().min(1).max(200),
});

// Parent Controls
export const parentControlsSchema = z.object({
  spendLimitDaily: z.number().int().min(0).max(1_000_000).optional().nullable(),
  spendLimitMonthly: z.number().int().min(0).max(1_000_000).optional().nullable(),
  blockedCategories: z.array(createEnumSchema(["BOOKS", "CREATIONS", "SERVICES", "TICKETS", "OTHER"] as const)).default([]),
  notifications: z.boolean().default(true),
});

// Team
export const createTeamSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  type: createEnumSchema(["CLUB", "CLASS", "PROJECT_GROUP", "HOUSE"] as const),
});

export const updateTeamSchema = createTeamSchema.partial();

// Merchant Partner
export const createMerchantSchema = z.object({
  name: z.string().min(1).max(100),
  category: createEnumSchema(["CAFE", "BOOKSTORE", "TRANSPORT", "GYM", "RESTAURANT", "OTHER"] as const),
  description: z.string().max(1000).optional(),
  contactEmail: z.string().email().optional(),
  phone: z.string().max(30).optional(),
  address: z.string().max(500).optional(),
  commissionRate: z.number().min(0).max(1).default(0.10),
  monthlyFee: z.number().int().min(0).default(0),
});

// Access Point
export const createAccessPointSchema = z.object({
  name: z.string().min(1).max(100),
  type: createEnumSchema(["DOOR", "LIBRARY", "PRINTER", "SPORTS", "DORMITORY", "CAFETERIA", "BUS"] as const),
  location: z.string().max(200).optional(),
  readerId: z.string().max(100).optional(),
  requiredRole: RoleEnum.optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// Season
export const createSeasonSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(1000).optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  rewards: z.record(z.string(), z.unknown()).optional(),
  isActive: z.boolean().default(false),
});

// Mission
export const createMissionSchema = z.object({
  seasonId: z.string().cuid().optional(),
  title: z.string().min(1).max(100),
  description: z.string().max(1000).optional(),
  type: createEnumSchema(["DAILY", "WEEKLY", "SEASONAL", "SPECIAL"] as const),
  requirements: z.object({
    type: createEnumSchema(["ATTENDANCE", "STREAK", "PROJECT_COMPLETED"] as const),
    count: z.number().int().min(1).max(1000),
    period: createEnumSchema(["WEEK", "MONTH", "YEAR"] as const).optional(),
    status: createEnumSchema(["PRESENT", "LATE_5_10", "LATE_11_20", "LATE_21_30"] as const).optional(),
  }),
  rewardPoints: z.number().int().min(0).default(0),
  rewardMerit: z.number().int().min(0).default(0),
  rewardItems: z.record(z.string(), z.unknown()).optional(),
  isActive: z.boolean().default(true),
});

// Vendor Charge
export const vendorChargeSchema = z.object({
  cardUid: z.string().min(1).max(120),
  amount: z.number().int().negative(),
  type: createEnumSchema(["BUS", "BUVETTE", "STORE", "CUSTOM", "MERCHANT_PAYMENT"] as const),
  note: z.string().max(500).optional(),
  merchantId: z.string().cuid(),
});

// User Level Config
export const userLevelConfigSchema = z.object({
  level: UserLevelEnum,
  minMeritScore: z.number().int().min(0),
  maxMeritScore: z.number().int().min(0).optional().nullable(),
  perks: z.record(z.string(), z.unknown()).optional(),
  badgeUrl: z.string().url().optional().nullable(),
});

// Query params
export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

/**
 * Validate request body against schema
 */
export async function validateBody<T>(request: Request, schema: z.ZodSchema<T>): Promise<{ success: true; data: T } | { success: false; error: NextResponse }> {
  try {
    const body = await request.json();
    const result = schema.safeParse(body);
    if (!result.success) {
      const error = NextResponse.json(
        { error: "Validation failed", details: result.error.flatten().fieldErrors },
        { status: 400 }
      );
      return { success: false, error };
    }
    return { success: true, data: result.data };
  } catch {
    const error = NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    return { success: false, error };
  }
}

/**
 * Validate query params against schema
 */
export function validateQuery<T>(searchParams: URLSearchParams, schema: z.ZodSchema<T>): { success: true; data: T } | { success: false; error: NextResponse } {
  const params = Object.fromEntries(searchParams.entries());
  const result = schema.safeParse(params);
  if (!result.success) {
    const error = NextResponse.json(
      { error: "Invalid query parameters", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
    return { success: false, error };
  }
  return { success: true, data: result.data };
}