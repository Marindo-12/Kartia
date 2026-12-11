import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { apiRateLimit } from "@/lib/middleware/rateLimit";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Apply rate limiting
  const rateLimitResponse = apiRateLimit(request as any);
  if (rateLimitResponse) return rateLimitResponse;

  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const season = await prisma.season.findUnique({
      where: { id },
      include: {
        missions: {
          orderBy: [{ type: "asc" }, { createdAt: "asc" }],
        },
        _count: { select: { missions: true } },
      },
    });

    if (!season) {
      return NextResponse.json({ error: "Season not found" }, { status: 404 });
    }

    return NextResponse.json({ season });
  } catch {
    return NextResponse.json({ error: "Failed to load season" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Apply rate limiting
  const rateLimitResponse = apiRateLimit(request as any);
  if (rateLimitResponse) return rateLimitResponse;

  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { name, description, startDate, endDate, rewards, isActive } = body;

    const existing = await prisma.season.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Season not found" }, { status: 404 });
    }

    // Validate dates if provided
    if (startDate || endDate) {
      const start = startDate ? new Date(startDate) : existing.startDate;
      const end = endDate ? new Date(endDate) : existing.endDate;
      if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
        return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
      }
    }

    // If activating this season, deactivate others
    if (isActive && !existing.isActive) {
      await prisma.season.updateMany({
        where: { isActive: true, id: { not: id } },
        data: { isActive: false },
      });
    }

    const season = await prisma.season.update({
      where: { id },
      data: {
        name: name?.trim() || existing.name,
        description: description?.trim() ?? existing.description,
        startDate: startDate ? new Date(startDate) : existing.startDate,
        endDate: endDate ? new Date(endDate) : existing.endDate,
        rewards: rewards ?? existing.rewards,
        isActive: isActive ?? existing.isActive,
      },
    });

    return NextResponse.json({ season });
  } catch (error) {
    console.error("Update season error:", error);
    return NextResponse.json({ error: "Failed to update season" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Apply rate limiting
  const rateLimitResponse = apiRateLimit(request as any);
  if (rateLimitResponse) return rateLimitResponse;

  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const existing = await prisma.season.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Season not found" }, { status: 404 });
    }

    // Cannot delete active season with missions
    if (existing.isActive) {
      const missionCount = await prisma.mission.count({ where: { seasonId: id, isActive: true } });
      if (missionCount > 0) {
        return NextResponse.json({ error: "Cannot delete active season with missions. Deactivate first." }, { status: 400 });
      }
    }

    await prisma.season.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete season error:", error);
    return NextResponse.json({ error: "Failed to delete season" }, { status: 500 });
  }
}