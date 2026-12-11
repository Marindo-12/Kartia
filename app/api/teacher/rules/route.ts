import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { createRule, getTeacherRules } from "@/lib/ruleEngine";
import { RuleHierarchy, RuleEventType } from "@prisma/client";
import { apiRateLimit } from "@/lib/middleware/rateLimit";
import { createRuleSchema, validateBody } from "@/lib/validators";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(request: Request) {
  // Apply rate limiting
  const rateLimitResponse = apiRateLimit(request as any);
  if (rateLimitResponse) return rateLimitResponse;
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as SessionUser).role;
  if (userRole !== "TEACHER" && userRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const teacherId = userRole === "ADMIN" ? undefined : (session.user as SessionUser).id;

  try {
    const rules = await getTeacherRules(teacherId || "");
    return NextResponse.json({ rules });
  } catch (error) {
    console.error("Get rules error:", error);
    return NextResponse.json({ error: "Failed to fetch rules" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  // Apply rate limiting
  const rateLimitResponse = apiRateLimit(request as any);
  if (rateLimitResponse) return rateLimitResponse;

  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as SessionUser).role;
  if (userRole !== "TEACHER" && userRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Validate request body with Zod
  const validation = await validateBody(request, createRuleSchema);
  if (!validation.success) return validation.error;

  const {
    name,
    description,
    eventType,
    hierarchy,
    establishmentId,
    departmentId,
    teacherId,
    courseId,
    points,
    conditions,
    validUntil,
    dailyCap,
    weeklyCap,
    monthlyCap,
  } = validation.data;

  // Teachers can only create TEACHER_COURSE rules for themselves
  const finalTeacherId = userRole === "ADMIN" ? teacherId : (session.user as SessionUser).id;
  const finalHierarchy = userRole === "ADMIN" ? hierarchy : "TEACHER_COURSE";

  try {
    const rule = await createRule({
      name,
      description,
      eventType,
      hierarchy: finalHierarchy,
      establishmentId,
      departmentId,
      teacherId: finalTeacherId,
      courseId,
      points,
      conditions,
      validUntil: validUntil ? new Date(validUntil) : undefined,
      createdById: (session.user as SessionUser).id,
      dailyCap,
      weeklyCap,
      monthlyCap,
    });

    return NextResponse.json({ rule });
  } catch (error) {
    console.error("Create rule error:", error);
    return NextResponse.json({ error: "Failed to create rule" }, { status: 500 });
  }
}
