import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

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

  const userRole = (session.user as SessionUser).role;

  // Only admins and teachers can view all disputes
  if (userRole !== "ADMIN" && userRole !== "TEACHER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status"); // OPEN, RESOLVED_BUYER, RESOLVED_SELLER, CLOSED

  try {
    const where: Record<string, string> = {};
    if (status) {
      where.status = status;
    }

    const disputes = await prisma.dispute.findMany({
      where,
      include: {
        order: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            product: {
              select: { id: true, name: true, price: true, sellerId: true },
              include: {
                seller: { select: { id: true, name: true, email: true } },
              },
            },
          },
        },
        openedBy: { select: { id: true, name: true, email: true } },
        resolvedBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ disputes });
  } catch (error) {
    console.error("Fetch disputes error:", error);
    return NextResponse.json({ error: "Failed to fetch disputes" }, { status: 500 });
  }
}