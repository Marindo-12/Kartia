import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { id } = await params;
    const body = await request.json();
    const status = body.status;
    const rejectionReason = typeof body.rejectionReason === "string" ? body.rejectionReason.trim() : "";
    if (status !== "APPROVED" && status !== "REJECTED") return NextResponse.json({ error: "Choose APPROVED or REJECTED" }, { status: 400 });
    if (status === "REJECTED" && !rejectionReason) return NextResponse.json({ error: "A reason is required when rejecting a listing" }, { status: 400 });

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    if (!product.isStudentListing) return NextResponse.json({ error: "Only student listings require moderation" }, { status: 400 });
    if (product.moderationStatus !== "PENDING") return NextResponse.json({ error: "This listing has already been moderated" }, { status: 409 });

    const updated = await prisma.$transaction(async (tx) => {
      const changed = await tx.product.updateMany({
        where: { id, isStudentListing: true, moderationStatus: "PENDING" },
        data: {
          moderationStatus: status,
          moderatedById: actor.id,
          moderatedAt: new Date(),
          rejectionReason: status === "REJECTED" ? rejectionReason.slice(0, 500) : null,
        },
      });
      if (changed.count !== 1) throw new Error("LISTING_ALREADY_MODERATED");
      await tx.auditLog.create({ data: {
        actorId: actor.id,
        action: status === "APPROVED" ? "APPROVE" : "REJECT",
        entityType: "Product",
        entityId: id,
        oldValues: { moderationStatus: product.moderationStatus },
        newValues: { moderationStatus: status, rejectionReason: status === "REJECTED" ? rejectionReason.slice(0, 500) : null },
        reason: status === "REJECTED" ? rejectionReason.slice(0, 500) : "Student listing approved for marketplace",
      } });
      return tx.product.findUniqueOrThrow({ where: { id }, include: { seller: { select: { id: true, name: true, email: true } } } });
    });
    return NextResponse.json({ product: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "LISTING_ALREADY_MODERATED") return NextResponse.json({ error: "This listing has already been moderated" }, { status: 409 });
    return NextResponse.json({ error: "Failed to moderate listing" }, { status: 500 });
  }
}
