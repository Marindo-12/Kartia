import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
}

const productCategories = new Set(["BOOKS", "CREATIONS", "SERVICES", "TICKETS", "OTHER"]);
const allowedImage = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as SessionUser;
  const { id } = await params;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid product details" }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid product details" }, { status: 400 });
    }

    const { name, description, price, stock, category, images } = body as Record<string, unknown>;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof price !== "number" ||
      typeof stock !== "number"
    ) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (!Number.isSafeInteger(price) || price <= 0 || !Number.isSafeInteger(stock) || stock <= 0 || stock > 10000) {
      return NextResponse.json({ error: "Price and stock must be valid positive integers" }, { status: 400 });
    }

    const productCategory = category ?? "OTHER";
    if (typeof productCategory !== "string" || !productCategories.has(productCategory)) {
      return NextResponse.json({ error: "Choose a valid product category" }, { status: 400 });
    }
    if (!Array.isArray(images) || images.length > 5) {
      return NextResponse.json({ error: "Images must be JPEG, PNG, or WebP and under 1 MB each" }, { status: 400 });
    }
    const safeImages: string[] = [];
    for (const image of images) {
      if (typeof image !== "string" || image.length > 1_500_000 || !allowedImage.test(image)) {
        return NextResponse.json({ error: "Images must be JPEG, PNG, or WebP and under 1 MB each" }, { status: 400 });
      }
      safeImages.push(image);
    }

    const existing = await prisma.product.findFirst({
      where: { id, sellerId: user.id, isStudentListing: true },
      select: { id: true },
    });
    if (!existing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    const product = await prisma.product.update({
      where: { id: existing.id },
      data: {
        name: name.trim().slice(0, 120),
        description: description.trim().slice(0, 2000),
        price,
        stock,
        category: productCategory,
        images: safeImages,
        moderationStatus: "PENDING",
        moderatedById: null,
        moderatedAt: null,
        rejectionReason: null,
      },
    });

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Update student product error:", error);
    return NextResponse.json({ error: "Failed to update listing" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as SessionUser;
  const { id } = await params;

  try {
    const listing = await prisma.product.findFirst({
      where: { id, sellerId: user.id, isStudentListing: true },
      select: { id: true, _count: { select: { orders: true } } },
    });
    if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    if (listing._count.orders > 0) {
      return NextResponse.json({ error: "Listings with purchase history cannot be deleted" }, { status: 409 });
    }

    await prisma.product.delete({ where: { id: listing.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      return NextResponse.json({ error: "Listings with purchase history cannot be deleted" }, { status: 409 });
    }
    console.error("Delete student product error:", error);
    return NextResponse.json({ error: "Failed to delete listing" }, { status: 500 });
  }
}
