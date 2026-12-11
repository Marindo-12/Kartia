import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { apiRateLimit } from "@/lib/middleware/rateLimit";
import { createMissionSchema, validateBody } from "@/lib/validators";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(request: Request) {
  // Apply rate limiting
  const rateLimitResponse = apiRateLimit(request as any);
  if (rateLimitResponse) return rateLimitResponse;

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
  // Apply rate limiting
  const rateLimitResponse = apiRateLimit(request as any);
  if (rateLimitResponse) return rateLimitResponse;

  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Validate request body with Zod
  const validation = await validateBody(request, createMissionSchema);
  if (!validation.success) return validation.error;

  const { seasonId, title, description, type, requirements, rewardPoints, rewardMerit, rewardItems, isActive } = validation.data;

  // If seasonId provided, validate it exists
  if (seasonId) {
    const season = await prisma.season.findUnique({ where: { id: seasonId } });
    if (!season) {
      return NextResponse.json({ error: "Season not found" }, { status: 404 });
    }
  }

  try {
    const mission = await prisma.mission.create({
      data: {
        seasonId: seasonId || null,
        title: title.trim(),
        description: description?.trim() || null,
        type,
        requirements: requirements as any,
        rewardPoints: Number.isSafeInteger(rewardPoints) && rewardPoints >= 0 ? rewardPoints : 0,
        rewardMerit: Number.isSafeInteger(rewardMerit) && rewardMerit >= 0 ? rewardMerit : 0,
        rewardItems: rewardItems as any ?? null,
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