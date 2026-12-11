import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const missions = await prisma.mission.findMany({
      include: {
        season: { select: { id: true, name: true, isActive: true } },
        _count: { select: { userMissions: true } },
      },
      orderBy: [{ season: { startDate: "desc" } }, { type: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ missions });
  } catch {
    return NextResponse.json({ error: "Failed to load missions" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { seasonId, title, description, type, requirements, rewardPoints, rewardMerit, rewardItems, isActive } = body;

    if (!title || !title.trim() || !type || !requirements) {
      return NextResponse.json({ error: "Title, type, and requirements are required" }, { status: 400 });
    }

    const validTypes = ["DAILY", "WEEKLY", "SEASONAL", "SPECIAL"];
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: "Invalid mission type" }, { status: 400 });
    }

    // Validate requirements structure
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

    // If seasonId provided, validate it exists
    if (seasonId) {
      const season = await prisma.season.findUnique({ where: { id: seasonId } });
      if (!season) {
        return NextResponse.json({ error: "Season not found" }, { status: 404 });
      }
    }

    const mission = await prisma.mission.create({
      data: {
        seasonId: seasonId || null,
        title: title.trim(),
        description: description?.trim() || null,
        type,
        requirements: requirements as Record<string, unknown>,
        rewardPoints: Number.isSafeInteger(rewardPoints) && rewardPoints >= 0 ? rewardPoints : 0,
        rewardMerit: Number.isSafeInteger(rewardMerit) && rewardMerit >= 0 ? rewardMerit : 0,
        rewardItems: rewardItems as Record<string, unknown> | null,
        isActive: isActive ?? true,
      },
      include: { season: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ mission }, { status: 201 });
  } catch (error) {
    console.error("Create mission error:", error);
    return NextResponse.json({ error: "Failed to create mission" }, { status: 500 });
  }
}