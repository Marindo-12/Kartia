import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { apiRateLimit } from "@/lib/middleware/rateLimit";
import { createSeasonSchema, validateBody } from "@/lib/validators";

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
    const seasons = await prisma.season.findMany({
      include: {
        _count: { select: { missions: true } },
        missions: { select: { id: true, title: true, type: true, isActive: true } },
      },
      orderBy: { startDate: "desc" },
    });
    return NextResponse.json({ seasons });
  } catch {
    return NextResponse.json({ error: "Failed to load seasons" }, { status: 500 });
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
  const validation = await validateBody(request, createSeasonSchema);
  if (!validation.success) return validation.error;

  const { name, description, startDate, endDate, rewards, isActive } = validation.data;

  const start = new Date(startDate);
  const end = new Date(endDate);

  // If activating this season, deactivate others
  if (isActive) {
    await prisma.season.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });
  }

  try {
    const season = await prisma.season.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        startDate: start,
        endDate: end,
        rewards: rewards as any ?? null,
        isActive: isActive ?? false,
      },
    });

    return NextResponse.json({ season }, { status: 201 });
  } catch (error) {
    console.error("Create season error:", error);
    return NextResponse.json({ error: "Failed to create season" }, { status: 500 });
  }
}