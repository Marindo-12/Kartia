import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { UserLevel } from "@prisma/client";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ level: string }> }) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { level } = await params;
  const body = await req.json();
  const { minMeritScore, maxMeritScore, perks, badgeUrl } = body;

  const config = await prisma.userLevelConfig.update({
    where: { level: level as UserLevel },
    data: { minMeritScore, maxMeritScore, perks, badgeUrl },
  });

  return NextResponse.json({ config });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ level: string }> }) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { level } = await params;
  await prisma.userLevelConfig.delete({ where: { level: level as UserLevel } });
  return NextResponse.json({ success: true });
}