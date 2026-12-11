import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  if (actor.role !== "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Verify child belongs to this parent
    const child = await prisma.user.findFirst({
      where: { id, parentId: actor.id },
      select: { id: true, name: true },
    });

    if (!child) {
      return NextResponse.json({ error: "Child not found" }, { status: 404 });
    }

    const { searchParams } = new URL(_request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 200);
    const offset = parseInt(searchParams.get("offset") || "0");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const where: Record<string, unknown> = { userId: child.id };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) (where.createdAt as Record<string, Date>).gte = new Date(startDate);
      if (endDate) (where.createdAt as Record<string, Date>).lte = new Date(endDate);
    }

    const [attendances, total, stats] = await Promise.all([
      prisma.attendance.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
        select: {
          id: true,
          sessionId: true,
          courseId: true,
          courseName: true,
          status: true,
          points: true,
          scannedAt: true,
          validatedBy: { select: { name: true } },
          rule: { select: { name: true, hierarchy: true } },
          createdAt: true,
        },
      }),
      prisma.attendance.count({ where }),
      prisma.attendance.groupBy({
        by: ["status"],
        where: { userId: child.id, ...(startDate || endDate ? { createdAt: {} } : {}) },
        _count: { status: true },
      }),
    ]);

    const statusCounts = stats.reduce((acc, s) => {
      acc[s.status] = s._count.status;
      return acc;
    }, {} as Record<string, number>);

    return NextResponse.json({
      child: { id: child.id, name: child.name },
      attendances,
      stats: {
        total: statusCounts.PRESENT || 0 + statusCounts.LATE_5_10 || 0 + statusCounts.LATE_11_20 || 0 + statusCounts.LATE_21_30 || 0 + statusCounts.ABSENT || 0 + statusCounts.JUSTIFIED || 0,
        present: statusCounts.PRESENT || 0,
        late: (statusCounts.LATE_5_10 || 0) + (statusCounts.LATE_11_20 || 0) + (statusCounts.LATE_21_30 || 0),
        absent: statusCounts.ABSENT || 0,
        justified: statusCounts.JUSTIFIED || 0,
      },
      pagination: { total, limit, offset },
    });
  } catch (error) {
    console.error("Parent child attendance error:", error);
    return NextResponse.json({ error: "Failed to load attendance" }, { status: 500 });
  }
}