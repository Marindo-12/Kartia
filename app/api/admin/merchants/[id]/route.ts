import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  try {
    const body = await request.json();
    const current = await prisma.merchantPartner.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Merchant partner not found" }, { status: 404 });
    const data: { ownerId?: string | null; isActive?: boolean; commissionRate?: number } = {};
    if (body.ownerId !== undefined) {
      if (body.ownerId !== null && typeof body.ownerId !== "string") return NextResponse.json({ error: "ownerId must be a vendor ID or null" }, { status: 400 });
      const ownerId = typeof body.ownerId === "string" && body.ownerId.trim() ? body.ownerId.trim() : null;
      if (ownerId !== null) {
        const vendor = await prisma.user.findFirst({ where: { id: ownerId, role: "VENDOR" }, select: { id: true } });
        if (!vendor) return NextResponse.json({ error: "Select an existing vendor account" }, { status: 400 });
      }
      data.ownerId = ownerId;
    }
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") return NextResponse.json({ error: "isActive must be true or false" }, { status: 400 });
      data.isActive = body.isActive;
    }
    if (body.commissionRate !== undefined) {
      if (typeof body.commissionRate !== "number" || !Number.isFinite(body.commissionRate) || body.commissionRate < 0 || body.commissionRate > 1) return NextResponse.json({ error: "Commission rate must be between 0 and 1" }, { status: 400 });
      data.commissionRate = body.commissionRate;
    }
    if (Object.keys(data).length === 0) return NextResponse.json({ error: "No changes supplied" }, { status: 400 });
    const merchant = await prisma.$transaction(async (tx) => {
      const updated = await tx.merchantPartner.update({ where: { id }, data });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "UPDATE", entityType: "MerchantPartner", entityId: id,
        oldValues: { ownerId: current.ownerId, isActive: current.isActive, commissionRate: current.commissionRate },
        newValues: data, reason: "Admin updated merchant partner settings",
      } });
      return updated;
    });
    return NextResponse.json({ merchant });
  } catch {
    return NextResponse.json({ error: "Failed to update merchant partner" }, { status: 500 });
  }
}
