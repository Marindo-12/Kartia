import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, description, price, stock, category, images, isStudentListing } = body;

    if (!name || !description || price === undefined || stock === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (price <= 0 || stock <= 0) {
      return NextResponse.json({ error: "Price and stock must be positive" }, { status: 400 });
    }

    // For student listings, set moderation to PENDING
    const moderationStatus = isStudentListing ? "PENDING" : "APPROVED";

    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        stock,
        category: category || "OTHER",
        sellerId: (session.user as any).id,
        isStudentListing: isStudentListing || false,
        moderationStatus,
        images: images || [],
        commissionRate: isStudentListing ? 0.05 : 0,
      },
    });

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}