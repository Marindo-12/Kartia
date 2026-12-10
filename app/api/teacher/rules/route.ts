import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { createRule, getTeacherRules } from "@/lib/ruleEngine";
import { RuleHierarchy, RuleEventType } from "@prisma/client";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET() {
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
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as SessionUser).role;
  if (userRole !== "TEACHER" && userRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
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
    } = body;

    // Validate required fields
    if (!name || !eventType || !hierarchy || points === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    const caps = [dailyCap, weeklyCap, monthlyCap];
    if (typeof points !== "number" || !Number.isSafeInteger(points) || caps.some((cap) => cap !== undefined && (!Number.isSafeInteger(cap) || cap < 0 || cap > 1_000_000))) {
      return NextResponse.json({ error: "Points must be a whole number and budget caps must be between 0 and 1,000,000" }, { status: 400 });
    }

    // Validate enums
    if (!Object.values(RuleHierarchy).includes(hierarchy)) {
      return NextResponse.json({ error: "Invalid hierarchy" }, { status: 400 });
    }
    if (!Object.values(RuleEventType).includes(eventType)) {
      return NextResponse.json({ error: "Invalid eventType" }, { status: 400 });
    }

    // Teachers can only create TEACHER_COURSE rules for themselves
    const finalTeacherId = userRole === "ADMIN" ? teacherId : (session.user as SessionUser).id;
    const finalHierarchy = userRole === "ADMIN" ? hierarchy : "TEACHER_COURSE";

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
