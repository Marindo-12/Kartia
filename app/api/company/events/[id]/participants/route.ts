import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "COMPANY" && actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const event = await prisma.companyEvent.findFirst({
      where: { id, ...(actor.role === "ADMIN" ? {} : { company: { createdById: actor.id } }) },
      select: { id: true },
    });
    if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    const participants = await prisma.eventParticipation.findMany({
      where: { eventId: id },
      select: {
        id: true, userId: true, rank: true, status: true, score: true,
        submissionUrl: true, awardedPoints: true, awardedPrize: true, createdAt: true,
        user: { select: { name: true, schoolLevel: true } },
      },
      orderBy: [{ rank: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ participants });
  } catch {
    return NextResponse.json({ error: "Failed to load participants" }, { status: 500 });
  }
}
