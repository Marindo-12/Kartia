import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  if (actor.role !== "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Verify child belongs to this parent
    const child = await prisma.user.findFirst({
      where: { id, parentId: actor.id },
      select: { id: true, name: true },
    });

    if (!child) {
      return NextResponse.json({ error: "Child not found" }, { status: 404 });
    }

    const { searchParams } = new URL(_request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 200);
    const offset = parseInt(searchParams.get("offset") || "0");
    const source = searchParams.get("source");

    const where: Record<string, unknown> = {
      userId: child.id,
      OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }],
    };

    if (source) {
      where.source = source;
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
        select: {
          id: true,
          amount: true,
          type: true,
          note: true,
          source: true,
          createdAt: true,
          contestation: { select: { id: true, status: true } },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    const earned = transactions.filter((tx) => tx.amount > 0).reduce((sum, tx) => sum + tx.amount, 0);
    const spent = transactions.filter((tx) => tx.amount < 0).reduce((sum, tx) => sum + tx.amount, 0);

    return NextResponse.json({
      child: { id: child.id, name: child.name },
      transactions,
      summary: { totalEarned: earned, totalSpent: Math.abs(spent), netPoints: earned + spent },
      pagination: { total, limit, offset },
    });
  } catch (error) {
    console.error("Parent child transactions error:", error);
    return NextResponse.json({ error: "Failed to load transactions" }, { status: 500 });
  }
}