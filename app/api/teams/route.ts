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
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as SessionUser).id;

  const teams = await prisma.team.findMany({
    include: {
      leader: { select: { id: true, name: true, email: true } },
      members: {
        where: { userId },
        select: { role: true },
      },
      _count: { select: { members: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const myTeams = teams.filter((t) => t.members.length > 0);
  const otherTeams = teams.filter((t) => t.members.length === 0);

  return NextResponse.json({ myTeams, otherTeams });
}