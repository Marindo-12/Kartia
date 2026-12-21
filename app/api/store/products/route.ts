import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const productCategories = new Set(["BOOKS", "CREATIONS", "SERVICES", "TICKETS", "OTHER"]);

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, description, price, stock, category, images } = body;
    const user = session.user as SessionUser;

    if (typeof name !== "string" || !name.trim() || typeof description !== "string" || !description.trim() || price === undefined || stock === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!Number.isSafeInteger(price) || price <= 0 || !Number.isSafeInteger(stock) || stock <= 0 || stock > 10000) {
      return NextResponse.json({ error: "Price and stock must be valid positive integers" }, { status: 400 });
    }
    const productCategory = category ?? "OTHER";
    if (typeof productCategory !== "string" || !productCategories.has(productCategory)) {
      return NextResponse.json({ error: "Choose a valid product category" }, { status: 400 });
    }

    if (!["STUDENT", "VENDOR", "CLUB", "COMPANY", "ADMIN", "TEACHER"].includes(user.role ?? "")) {
      return NextResponse.json({ error: "Your role cannot create listings" }, { status: 403 });
    }

    // Listing type and moderation are derived from the authenticated account, never from client input.
    const isStudentListing = user.role === "STUDENT";
    const moderationStatus = isStudentListing ? "PENDING" : "APPROVED";
    if (!Array.isArray(images) || images.length > 5) {
      return NextResponse.json({ error: "Add up to five product images" }, { status: 400 });
    }
    const allowedImage = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
    if (images.some((image) => typeof image !== "string" || image.length > 1_500_000 || !allowedImage.test(image))) {
      return NextResponse.json({ error: "Images must be JPEG, PNG, or WebP and under 1 MB each" }, { status: 400 });
    }
    const safeImages = images as string[];

    const product = await prisma.product.create({
      data: {
        name: name.trim().slice(0, 120),
        description: description.trim().slice(0, 2000),
        price,
        stock,
        category: productCategory,
        sellerId: user.id,
        isStudentListing,
        moderationStatus,
        images: safeImages,
        commissionRate: isStudentListing ? 0.05 : 0,
      },
    });

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
