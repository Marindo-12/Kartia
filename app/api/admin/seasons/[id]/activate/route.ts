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

export async function POST(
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
      include: { _count: { select: { missions: { where: { isActive: true } } } } },
    });

    if (!season) {
      return NextResponse.json({ error: "Season not found" }, { status: 404 });
    }

    if (season._count.missions === 0) {
      return NextResponse.json({ error: "Season must have at least one active mission" }, { status: 400 });
    }

    if (season.endDate < new Date()) {
      return NextResponse.json({ error: "Cannot activate an ended season" }, { status: 400 });
    }

    // Deactivate other seasons and activate this one
    const activated = await prisma.$transaction(async (tx) => {
      await tx.season.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
      return tx.season.update({
        where: { id },
        data: { isActive: true },
      });
    });

    return NextResponse.json({ season: activated });
  } catch (error) {
    console.error("Activate season error:", error);
    return NextResponse.json({ error: "Failed to activate season" }, { status: 500 });
  }
}