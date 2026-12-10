import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { RuleHierarchy, RuleEventType } from "@prisma/client";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as SessionUser).role;
  if (userRole !== "TEACHER" && userRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const {
      name,
      description,
      eventType,
      hierarchy,
      points,
      conditions,
      isActive,
      validUntil,
      dailyCap,
      weeklyCap,
      monthlyCap,
    } = body;

    // Check ownership
    const existingRule = await prisma.rule.findUnique({ where: { id } });
    if (!existingRule) {
      return NextResponse.json({ error: "Rule not found" }, { status: 404 });
    }

    if (userRole !== "ADMIN" && existingRule.teacherId !== (session.user as SessionUser).id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Validate enums if provided
    if (eventType && !Object.values(RuleEventType).includes(eventType)) {
      return NextResponse.json({ error: "Invalid eventType" }, { status: 400 });
    }
    if (hierarchy && !Object.values(RuleHierarchy).includes(hierarchy)) {
      return NextResponse.json({ error: "Invalid hierarchy" }, { status: 400 });
    }
    const caps = [dailyCap, weeklyCap, monthlyCap];
    if ((points !== undefined && (typeof points !== "number" || !Number.isSafeInteger(points))) || caps.some((cap) => cap !== undefined && (!Number.isSafeInteger(cap) || cap < 0 || cap > 1_000_000))) {
      return NextResponse.json({ error: "Points must be a whole number and budget caps must be between 0 and 1,000,000" }, { status: 400 });
    }

    // Teachers can only update TEACHER_COURSE rules
    const finalHierarchy = userRole === "ADMIN" ? hierarchy : "TEACHER_COURSE";

    const rule = await prisma.rule.update({
      where: { id },
      data: {
        name,
        description,
        eventType,
        hierarchy: finalHierarchy,
        points,
        conditions,
        isActive,
        validUntil: validUntil ? new Date(validUntil) : undefined,
      },
    });

    // Update budget if provided
    if (finalHierarchy === "TEACHER_COURSE" && existingRule.teacherId) {
      await prisma.ruleBudget.upsert({
        where: { ruleId_teacherId: { ruleId: id, teacherId: existingRule.teacherId } },
        update: {
          dailyCap: dailyCap ?? 500,
          weeklyCap: weeklyCap ?? 2000,
          monthlyCap: monthlyCap ?? 5000,
        },
        create: {
          ruleId: id,
          teacherId: existingRule.teacherId,
          dailyCap: dailyCap || 500,
          weeklyCap: weeklyCap || 2000,
          monthlyCap: monthlyCap || 5000,
        },
      });
    }

    return NextResponse.json({ rule });
  } catch (error) {
    console.error("Update rule error:", error);
    return NextResponse.json({ error: "Failed to update rule" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as SessionUser).role;
  if (userRole !== "TEACHER" && userRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;

    const existingRule = await prisma.rule.findUnique({ where: { id } });
    if (!existingRule) {
      return NextResponse.json({ error: "Rule not found" }, { status: 404 });
    }

    if (userRole !== "ADMIN" && existingRule.teacherId !== (session.user as SessionUser).id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.rule.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete rule error:", error);
    return NextResponse.json({ error: "Failed to delete rule" }, { status: 500 });
  }
}
