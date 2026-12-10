import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const categories = ["CAFE", "BOOKSTORE", "TRANSPORT", "GYM", "RESTAURANT", "OTHER"];

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if ((session.user as SessionUser).role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const [merchants, vendors] = await Promise.all([
      prisma.merchantPartner.findMany({ include: { owner: { select: { id: true, name: true, email: true } }, _count: { select: { transactions: true } } }, orderBy: { name: "asc" } }),
      prisma.user.findMany({ where: { role: "VENDOR" }, select: { id: true, name: true, email: true }, orderBy: { name: "asc" } }),
    ]);
    return NextResponse.json({ merchants, vendors });
  } catch {
    return NextResponse.json({ error: "Failed to load merchant partners" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const category = body.category;
    const ownerId = typeof body.ownerId === "string" && body.ownerId ? body.ownerId : null;
    const commissionRate = body.commissionRate;
    const monthlyFee = body.monthlyFee ?? 0;
    if (!name || name.length > 140 || !categories.includes(category)) return NextResponse.json({ error: "Name and valid category are required" }, { status: 400 });
    if (typeof commissionRate !== "number" || !Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 1 || !Number.isSafeInteger(monthlyFee) || monthlyFee < 0) {
      return NextResponse.json({ error: "Commission rate or monthly fee is invalid" }, { status: 400 });
    }
    if (ownerId) {
      const vendor = await prisma.user.findFirst({ where: { id: ownerId, role: "VENDOR" }, select: { id: true } });
      if (!vendor) return NextResponse.json({ error: "Select an existing vendor account" }, { status: 400 });
    }
    const optional = (value: unknown, max: number) => typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
    const merchant = await prisma.$transaction(async (tx) => {
      const created = await tx.merchantPartner.create({ data: {
        name, category, ownerId, commissionRate, monthlyFee,
        description: optional(body.description, 2000), contactEmail: optional(body.contactEmail, 254),
        phone: optional(body.phone, 80), address: optional(body.address, 300),
      } });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "CREATE", entityType: "MerchantPartner", entityId: created.id,
        newValues: { name, category, ownerId, commissionRate, monthlyFee }, reason: "Admin onboarded merchant partner",
      } });
      return created;
    });
    return NextResponse.json({ merchant }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create merchant partner" }, { status: 500 });
  }
}
