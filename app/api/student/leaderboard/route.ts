import { auth } from "@/lib/auth";
import { getOptInLeaderboard } from "@/lib/leaderboard";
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
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (!["STUDENT", "TEACHER", "ADMIN"].includes(actor.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    return NextResponse.json(await getOptInLeaderboard(actor.id));
  } catch {
    return NextResponse.json({ error: "Failed to load leaderboard" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    if (typeof body.enabled !== "boolean") return NextResponse.json({ error: "enabled must be true or false" }, { status: 400 });
    const preference = await prisma.$transaction(async (tx) => {
      const student = await tx.user.findUniqueOrThrow({ where: { id: actor.id }, select: { leaderboardOptIn: true } });
      const updated = await tx.user.update({
        where: { id: actor.id },
        data: { leaderboardOptIn: body.enabled, leaderboardOptInAt: body.enabled ? new Date() : null },
        select: { leaderboardOptIn: true, leaderboardOptInAt: true },
      });
      if (student.leaderboardOptIn !== body.enabled) {
        await tx.auditLog.create({ data: {
          actorId: actor.id, action: "UPDATE", entityType: "User", entityId: actor.id,
          oldValues: { leaderboardOptIn: student.leaderboardOptIn },
          newValues: { leaderboardOptIn: updated.leaderboardOptIn },
          reason: "Student changed leaderboard visibility preference",
        } });
      }
      return updated;
    });
    return NextResponse.json({ preference });
  } catch {
    return NextResponse.json({ error: "Could not update leaderboard preference" }, { status: 500 });
  }
}
