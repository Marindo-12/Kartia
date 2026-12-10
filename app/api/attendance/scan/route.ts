import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { processAttendance } from "@/lib/ruleEngine";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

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
    const { cardUid, sessionId, courseId, courseName, status, metadata } = body;

    if (typeof cardUid !== "string" || !cardUid.trim() || cardUid.length > 200 || typeof sessionId !== "string" || !sessionId.trim() || sessionId.length > 120 || typeof status !== "string") {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if ((courseId !== undefined && (typeof courseId !== "string" || courseId.length > 120)) || (courseName !== undefined && (typeof courseName !== "string" || courseName.length > 200)) || (metadata !== undefined && (!metadata || typeof metadata !== "object" || Array.isArray(metadata)))) {
      return NextResponse.json({ error: "Course information or scan metadata is invalid" }, { status: 400 });
    }

    // Validate status
    const validStatuses = ["PRESENT", "LATE_5_10", "LATE_11_20", "LATE_21_30", "ABSENT", "JUSTIFIED"] as const;
    const attendanceStatus = validStatuses.find((value) => value === status);
    if (!attendanceStatus) return NextResponse.json({ error: "Invalid status" }, { status: 400 });

    // Find card and user
    const card = await prisma.card.findUnique({
      where: { uid: cardUid.trim() },
      include: { user: { select: { id: true, name: true, role: true } } },
    });

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    if (card.blocked) {
      return NextResponse.json({ error: "Card is blocked" }, { status: 400 });
    }
    if (card.user.role !== "STUDENT") {
      return NextResponse.json({ error: "Attendance can only be recorded for student cards" }, { status: 400 });
    }

    // Process attendance through rule engine
    const result = await processAttendance({
      userId: card.userId,
      sessionId: sessionId.trim(),
      courseId: typeof courseId === "string" && courseId.trim() ? courseId.trim() : undefined,
      courseName: typeof courseName === "string" && courseName.trim() ? courseName.trim() : undefined,
      status: attendanceStatus,
      scannedAt: new Date(),
      validatedById: (session.user as SessionUser).id,
      metadata,
    });

    return NextResponse.json({
      success: true,
      attendance: result.attendance,
      transactions: result.transactions,
      studentName: card.user.name,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Attendance has already been recorded for this student and session" }, { status: 409 });
    }
    console.error("Attendance scan error:", error);
    return NextResponse.json({ error: "Failed to process attendance" }, { status: 500 });
  }
}
