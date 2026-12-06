import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();

  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const cards = await prisma.card.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ cards });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { uid, userId, design } = body;

    if (!uid || !userId) {
      return NextResponse.json({ error: "UID and userId required" }, { status: 400 });
    }

    const card = await prisma.card.create({
      data: {
        uid,
        userId,
        design: design || "b",
      },
      include: { user: true },
    });

    return NextResponse.json({ card });
  } catch (error) {
    console.error("Create card error:", error);
    return NextResponse.json({ error: "Failed to create card" }, { status: 500 });
  }
}