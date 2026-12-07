import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { processAttendance } from "@/lib/ruleEngine";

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
    const { cardUid, sessionId, courseId, courseName, status, metadata } = body;

    if (!cardUid || !sessionId || !status) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Validate status
    const validStatuses = ["PRESENT", "LATE_5_10", "LATE_11_20", "LATE_21_30", "ABSENT", "JUSTIFIED"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    // Find card and user
    const { prisma } = await import("@/lib/prisma");
    const card = await prisma.card.findUnique({
      where: { uid: cardUid },
      include: { user: true },
    });

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    if (card.blocked) {
      return NextResponse.json({ error: "Card is blocked" }, { status: 400 });
    }

    // Process attendance through rule engine
    const result = await processAttendance({
      userId: card.userId,
      sessionId,
      courseId,
      courseName,
      status,
      scannedAt: new Date(),
      validatedById: (session.user as any).id,
      metadata,
    });

    return NextResponse.json({
      success: true,
      attendance: result.attendance,
      transactions: result.transactions,
      studentName: card.user.name,
    });
  } catch (error) {
    console.error("Attendance scan error:", error);
    return NextResponse.json({ error: "Failed to process attendance" }, { status: 500 });
  }
}