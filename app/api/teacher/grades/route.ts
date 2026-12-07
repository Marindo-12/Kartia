import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { processAcademicResult } from "@/lib/ruleEngine";

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as any).role;
  if (userRole !== "TEACHER" && userRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { userId, courseId, courseName, grade, maxGrade, metadata } = body;

    if (!userId || !courseId || !courseName || grade === undefined || maxGrade === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (grade < 0 || grade > maxGrade) {
      return NextResponse.json({ error: "Invalid grade" }, { status: 400 });
    }

    const result = await processAcademicResult({
      userId,
      courseId,
      courseName,
      grade,
      maxGrade,
      teacherId: (session.user as any).id,
      metadata,
    });

    return NextResponse.json({
      success: true,
      transactions: result.transactions,
    });
  } catch (error) {
    console.error("Grade submission error:", error);
    return NextResponse.json({ error: "Failed to process grade" }, { status: 500 });
  }
}