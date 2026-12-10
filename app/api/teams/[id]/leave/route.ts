import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as SessionUser).id;
  const { id } = await params;

  const member = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: id, userId } },
  });
  if (!member) {
    return NextResponse.json({ error: "Not a member" }, { status: 400 });
  }

  if (member.role === "LEADER") {
    const otherMembers = await prisma.teamMember.count({
      where: { teamId: id, NOT: { userId } },
    });
    if (otherMembers > 0) {
      return NextResponse.json({ error: "Leader must transfer leadership before leaving" }, { status: 400 });
    }
  }

  await prisma.teamMember.delete({ where: { teamId_userId: { teamId: id, userId } } });
  return NextResponse.json({ success: true });
}