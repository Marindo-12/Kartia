import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { dateRangeSchema, paginationSchema } from "@/lib/validators";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  if (actor.role !== "TEACHER" && actor.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);

  const dateRange = dateRangeSchema.safeParse(Object.fromEntries(searchParams.entries()));
  const pagination = paginationSchema.safeParse(Object.fromEntries(searchParams.entries()));

  if (!pagination.success) {
    return NextResponse.json({ error: "Invalid pagination", details: pagination.error.flatten().fieldErrors }, { status: 400 });
  }

  const { limit, offset } = pagination.data;

  const teacherId = actor.role === "ADMIN" ? searchParams.get("teacherId") : actor.id;
  if (!teacherId && actor.role === "ADMIN") {
    return NextResponse.json({ error: "Teacher ID required for admin" }, { status: 400 });
  }

  const where: Record<string, unknown> = {};
  if (dateRange.success && (dateRange.data.startDate || dateRange.data.endDate)) {
    where.createdAt = {};
    if (dateRange.data.startDate) (where.createdAt as Record<string, Date>).gte = new Date(dateRange.data.startDate);
    if (dateRange.data.endDate) (where.createdAt as Record<string, Date>).lte = new Date(dateRange.data.endDate);
  }

  try {
    // Get teacher's courses from rules
    const teacherRules = await prisma.rule.findMany({
      where: {
        teacherId,
        hierarchy: "TEACHER_COURSE",
        isActive: true,
      },
      select: { id: true, courseId: true, courseName: true, eventType: true, points: true },
    });

    const courseIds = [...new Set(teacherRules.map((r) => r.courseId).filter(Boolean))] as string[];
    const courseNames = new Map(teacherRules.map((r) => [r.courseId, r.courseName]).filter(([, v]) => v));

    // Attendance stats
    const attendanceWhere = {
      ...where,
      ...(courseIds.length > 0 ? { courseId: { in: courseIds } } : {}),
      validatedById: teacherId,
    };

    const [totalAttendances, attendanceByStatus, attendanceByCourse, recentAttendances] = await Promise.all([
      prisma.attendance.count({ where: attendanceWhere }),
      prisma.attendance.groupBy({
        by: ["status"],
        where: attendanceWhere,
        _count: { status: true },
      }),
      prisma.attendance.groupBy({
        by: ["courseId"],
        where: attendanceWhere,
        _count: { courseId: true },
        _sum: { points: true },
      }),
      prisma.attendance.findMany({
        where: attendanceWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
        select: {
          id: true,
          userId: true,
          user: { select: { name: true } },
          courseId: true,
          courseName: true,
          status: true,
          points: true,
          createdAt: true,
          rule: { select: { name: true } },
        },
      }),
    ]);

    // Points awarded by this teacher
    const pointsAwarded = await prisma.transaction.aggregate({
      where: { validatorId: teacherId, amount: { gt: 0 }, ...where },
      _sum: { amount: true },
      _count: true,
    });

    // Attendance by student
    const attendanceByStudent = await prisma.attendance.groupBy({
      by: ["userId"],
      where: attendanceWhere,
      _count: { userId: true },
      _sum: { points: true },
      orderBy: { _sum: { points: "desc" } },
      take: 20,
    });

    const studentDetails = await Promise.all(
      attendanceByStudent.map(async (a) => {
        const student = await prisma.user.findUnique({
          where: { id: a.userId },
          select: { id: true, name: true, meritScore: true, level: true },
        });
        return {
          ...student,
          attendanceCount: a._count.userId,
          totalPoints: a._sum.points ?? 0,
        };
      })
    );

    const statusCounts = attendanceByStatus.reduce((acc, s) => {
      acc[s.status] = s._count.status;
      return acc;
    }, {} as Record<string, number>);

    return NextResponse.json({
      analytics: {
        teacher: { id: teacherId },
        dateRange: dateRange.success ? dateRange.data : null,
        summary: {
          totalAttendances,
          totalPointsAwarded: pointsAwarded._sum.amount ?? 0,
          transactionsCount: pointsAwarded._count,
          presentCount: statusCounts.PRESENT || 0,
          lateCount: (statusCounts.LATE_5_10 || 0) + (statusCounts.LATE_11_20 || 0) + (statusCounts.LATE_21_30 || 0),
          absentCount: statusCounts.ABSENT || 0,
          justifiedCount: statusCounts.JUSTIFIED || 0,
        },
        byCourse: attendanceByCourse.map((c) => ({
          courseId: c.courseId,
          courseName: courseNames.get(c.courseId) || "Unknown",
          attendanceCount: c._count.courseId,
          totalPoints: c._sum.points ?? 0,
        })),
        topStudents: studentDetails,
        recentAttendances,
      },
    });
  } catch (error) {
    console.error("Teacher analytics error:", error);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}