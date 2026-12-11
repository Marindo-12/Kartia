import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { attendanceStreak, previousSchoolDay, dayKey } from "@/lib/missions";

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

  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const [streak, attendances] = await Promise.all([
      prisma.streak.findUnique({ where: { userId: actor.id } }),
      prisma.attendance.findMany({
        where: { userId: actor.id, status: { in: ["PRESENT", "LATE_5_10", "LATE_11_20", "LATE_21_30"] } },
        select: { createdAt: true, status: true, courseName: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    // Calculate current streak from attendance records
    const attendanceDates = attendances.map((a) => a.createdAt);
    const calculatedStreak = attendanceStreak(attendanceDates);

    // Get recent attendance history (last 30 school days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 45); // ~30 school days

    const recentAttendances = attendances
      .filter((a) => a.createdAt >= thirtyDaysAgo)
      .map((a) => ({
        date: a.createdAt.toISOString().split("T")[0],
        status: a.status,
        course: a.courseName,
      }));

    return NextResponse.json({
      streak: streak
        ? {
            currentStreak: streak.currentStreak,
            longestStreak: streak.longestStreak,
            lastActivityDate: streak.lastActivityDate?.toISOString() ?? null,
            streakType: streak.streakType,
          }
        : { currentStreak: 0, longestStreak: 0, lastActivityDate: null, streakType: "ATTENDANCE" },
      calculatedStreak,
      recentAttendances,
      totalAttendances: attendances.length,
    });
  } catch (error) {
    console.error("Get streak error:", error);
    return NextResponse.json({ error: "Failed to load streak" }, { status: 500 });
  }
}