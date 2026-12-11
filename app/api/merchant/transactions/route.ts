import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { paginationSchema, dateRangeSchema } from "@/lib/validators";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  if (!["VENDOR", "ADMIN"].includes(actor.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);

  // Validate query params
  const pagination = paginationSchema.safeParse(Object.fromEntries(searchParams.entries()));
  const dateRange = dateRangeSchema.safeParse(Object.fromEntries(searchParams.entries()));

  if (!pagination.success) {
    return NextResponse.json({ error: "Invalid pagination", details: pagination.error.flatten().fieldErrors }, { status: 400 });
  }

  const { limit, offset } = pagination.data;

  try {
    // Get merchant(s) for this vendor
    const merchantWhere = actor.role === "ADMIN" ? {} : { ownerId: actor.id };
    const merchants = await prisma.merchantPartner.findMany({
      where: { ...merchantWhere, isActive: true },
      select: { id: true },
    });

    if (merchants.length === 0 && actor.role !== "ADMIN") {
      return NextResponse.json({ error: "No active merchant found for this account" }, { status: 404 });
    }

    const merchantIds = merchants.map((m) => m.id);

    const where: Record<string, unknown> = {
      merchantId: actor.role === "ADMIN" ? undefined : { in: merchantIds },
    };

    if (dateRange.success && (dateRange.data.startDate || dateRange.data.endDate)) {
      where.createdAt = {};
      if (dateRange.data.startDate) (where.createdAt as Record<string, Date>).gte = new Date(dateRange.data.startDate);
      if (dateRange.data.endDate) (where.createdAt as Record<string, Date>).lte = new Date(dateRange.data.endDate);
    }

    const [transactions, total, summary] = await Promise.all([
      prisma.merchantTransaction.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
        include: {
          merchant: { select: { id: true, name: true } },
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.merchantTransaction.count({ where }),
      prisma.merchantTransaction.aggregate({
        where,
        _sum: { amount: true, commission: true },
        _count: true,
      }),
    ]);

    const totalAmount = summary._sum.amount ?? 0;
    const totalCommission = summary._sum.commission ?? 0;
    const netAmount = totalAmount + totalCommission; // amount is negative, commission is positive

    return NextResponse.json({
      transactions,
      summary: {
        totalTransactions: summary._count,
        totalPointsSpent: Math.abs(totalAmount),
        totalCommission,
        merchantNet: Math.abs(netAmount),
      },
      pagination: { total, limit, offset },
    });
  } catch (error) {
    console.error("Merchant transactions error:", error);
    return NextResponse.json({ error: "Failed to load transactions" }, { status: 500 });
  }
}