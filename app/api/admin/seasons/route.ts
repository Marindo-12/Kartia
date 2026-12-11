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
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, description, startDate, endDate, rewards, isActive } = body;

    if (!name || !name.trim() || !startDate || !endDate) {
      return NextResponse.json({ error: "Name, start date, and end date are required" }, { status: 400 });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
      return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
    }

    // If activating this season, deactivate others
    if (isActive) {
      await prisma.season.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
    }

    const season = await prisma.season.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        startDate: start,
        endDate: end,
        rewards: rewards as Record<string, unknown> | null,
        isActive: isActive ?? false,
      },
    });

    return NextResponse.json({ season }, { status: 201 });
  } catch (error) {
    console.error("Create season error:", error);
    return NextResponse.json({ error: "Failed to create season" }, { status: 500 });
  }
}