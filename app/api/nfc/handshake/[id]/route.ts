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

  const userId = (session.user as SessionUser).id;
  const { id } = await params;

  try {
    const handshake = await prisma.nFCHandshake.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            product: { select: { id: true, name: true, price: true, sellerId: true } },
          },
        },
        buyer: { select: { id: true, name: true } },
        seller: { select: { id: true, name: true } },
      },
    });

    if (!handshake) {
      return NextResponse.json({ error: "Handshake not found" }, { status: 404 });
    }

    // Only buyer, seller, or admin can view
    const isBuyer = handshake.buyerId === userId;
    const isSeller = handshake.sellerId === userId;
    const isAdmin = (session.user as SessionUser).role === "ADMIN";

    if (!isBuyer && !isSeller && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ handshake });
  } catch (error) {
    console.error("NFC handshake get error:", error);
    return NextResponse.json({ error: "Failed to get handshake" }, { status: 500 });
  }
}