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
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const mission = await prisma.mission.findUnique({
      where: { id },
      include: {
        season: { select: { id: true, name: true, isActive: true } },
        userMissions: {
          select: { id: true, userId: true, progress: true, completed: true, claimed: true, createdAt: true },
        },
        _count: { select: { userMissions: true } },
      },
    });

    if (!mission) {
      return NextResponse.json({ error: "Mission not found" }, { status: 404 });
    }

    return NextResponse.json({ mission });
  } catch {
    return NextResponse.json({ error: "Failed to load mission" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { seasonId, title, description, type, requirements, rewardPoints, rewardMerit, rewardItems, isActive } = body;

    const existing = await prisma.mission.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Mission not found" }, { status: 404 });
    }

    // Validate type if provided
    if (type) {
      const validTypes = ["DAILY", "WEEKLY", "SEASONAL", "SPECIAL"];
      if (!validTypes.includes(type)) {
        return NextResponse.json({ error: "Invalid mission type" }, { status: 400 });
      }
    }

    // Validate requirements if provided
    if (requirements) {
      const req = requirements as { type?: string; count?: number; period?: string; status?: string };
      if (!req.type || !["ATTENDANCE", "STREAK", "PROJECT_COMPLETED"].includes(req.type)) {
        return NextResponse.json({ error: "Invalid requirements type" }, { status: 400 });
      }
      if (typeof req.count !== "number" || !Number.isSafeInteger(req.count) || req.count < 1 || req.count > 1000) {
        return NextResponse.json({ error: "Requirements count must be 1-1000" }, { status: 400 });
      }
      if (req.period && !["WEEK", "MONTH", "YEAR"].includes(req.period)) {
        return NextResponse.json({ error: "Invalid period" }, { status: 400 });
      }
    }

    // If seasonId provided, validate it exists
    if (seasonId) {
      const season = await prisma.season.findUnique({ where: { id: seasonId } });
      if (!season) {
        return NextResponse.json({ error: "Season not found" }, { status: 404 });
      }
    }

    const mission = await prisma.mission.update({
      where: { id },
      data: {
        seasonId: seasonId !== undefined ? (seasonId || null) : existing.seasonId,
        title: title?.trim() || existing.title,
        description: description?.trim() ?? existing.description,
        type: type || existing.type,
        requirements: requirements ?? existing.requirements,
        rewardPoints: rewardPoints !== undefined && Number.isSafeInteger(rewardPoints) && rewardPoints >= 0 ? rewardPoints : existing.rewardPoints,
        rewardMerit: rewardMerit !== undefined && Number.isSafeInteger(rewardMerit) && rewardMerit >= 0 ? rewardMerit : existing.rewardMerit,
        rewardItems: rewardItems ?? existing.rewardItems,
        isActive: isActive ?? existing.isActive,
      },
      include: { season: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ mission });
  } catch (error) {
    console.error("Update mission error:", error);
    return NextResponse.json({ error: "Failed to update mission" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const existing = await prisma.mission.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Mission not found" }, { status: 404 });
    }

    // Check if any student has claimed this mission
    const claimedCount = await prisma.userMission.count({
      where: { missionId: id, claimed: true },
    });

    if (claimedCount > 0) {
      return NextResponse.json({ error: "Cannot delete mission with claimed rewards. Deactivate instead." }, { status: 400 });
    }

    await prisma.mission.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete mission error:", error);
    return NextResponse.json({ error: "Failed to delete mission" }, { status: 500 });
  }
}