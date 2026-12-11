import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { processAttendance } from "@/lib/ruleEngine";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { scanRateLimit } from "@/lib/middleware/rateLimit";
import { attendanceScanSchema, validateBody } from "@/lib/validators";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(request: Request) {
  // Apply rate limiting
  const rateLimitResponse = scanRateLimit(request as any);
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
  const validation = await validateBody(request, attendanceScanSchema);
  if (!validation.success) return validation.error;

  const { cardUid, sessionId, courseId, courseName, status, metadata } = validation.data;

  try {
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

    // Validate status
    const validStatuses = ["PRESENT", "LATE_5_10", "LATE_11_20", "LATE_21_30", "ABSENT", "JUSTIFIED"] as const;
    const attendanceStatus = validStatuses.find((value) => value === status);
    if (!attendanceStatus) return NextResponse.json({ error: "Invalid status" }, { status: 400 });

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