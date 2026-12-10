import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { processAcademicResult } from "@/lib/ruleEngine";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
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
    const { userId, courseId, courseName, grade, maxGrade, metadata } = body;

    if (typeof userId !== "string" || !userId || typeof courseId !== "string" || !courseId.trim() || typeof courseName !== "string" || !courseName.trim() || typeof grade !== "number" || typeof maxGrade !== "number") {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!Number.isFinite(grade) || !Number.isFinite(maxGrade) || maxGrade <= 0 || grade < 0 || grade > maxGrade || courseId.length > 120 || courseName.trim().length > 200 || (metadata !== undefined && (!metadata || typeof metadata !== "object" || Array.isArray(metadata)))) {
      return NextResponse.json({ error: "Invalid grade" }, { status: 400 });
    }

    const student = await prisma.user.findFirst({ where: { id: userId, role: "STUDENT" }, select: { id: true } });
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

    const result = await processAcademicResult({
      userId,
      courseId: courseId.trim(),
      courseName: courseName.trim(),
      grade,
      maxGrade,
      teacherId: (session.user as SessionUser).id,
      metadata,
    });

    return NextResponse.json({
      success: true,
      duplicate: result.duplicate ?? false,
      transactions: result.transactions,
    });
  } catch (error) {
    console.error("Grade submission error:", error);
    return NextResponse.json({ error: "Failed to process grade" }, { status: 500 });
  }
}
