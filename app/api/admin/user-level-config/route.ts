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

  const configs = await prisma.userLevelConfig.findMany({
    orderBy: { level: "asc" },
  });

  return NextResponse.json({ configs });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { level, minMeritScore, maxMeritScore, perks, badgeUrl } = body;

  if (!level || minMeritScore === undefined) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const config = await prisma.userLevelConfig.create({
    data: { level, minMeritScore, maxMeritScore, perks, badgeUrl },
  });

  return NextResponse.json({ config });
}