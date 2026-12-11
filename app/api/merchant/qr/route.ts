import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  if (actor.role !== "VENDOR" && actor.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const merchantWhere = actor.role === "ADMIN" ? { isActive: true } : { ownerId: actor.id, isActive: true };
    const merchant = await prisma.merchantPartner.findFirst({
      where: merchantWhere,
      select: { id: true, name: true, qrCode: true, category: true },
    });

    if (!merchant) {
      return NextResponse.json({ error: "No active merchant found" }, { status: 404 });
    }

    // Generate QR code data if not present
    let qrData = merchant.qrCode;
    if (!qrData) {
      qrData = `kartia:merchant:${merchant.id}`;
      await prisma.merchantPartner.update({
        where: { id: merchant.id },
        data: { qrCode: qrData },
      });
    }

    // Generate QR code URL (using a QR code service or returning data for frontend to generate)
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrData)}`;

    return NextResponse.json({
      merchant: {
        id: merchant.id,
        name: merchant.name,
        category: merchant.category,
        qrCode: qrData,
        qrCodeUrl,
      },
    });
  } catch (error) {
    console.error("Merchant QR error:", error);
    return NextResponse.json({ error: "Failed to get QR code" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  if (actor.role !== "VENDOR" && actor.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const merchantWhere = actor.role === "ADMIN" ? { isActive: true } : { ownerId: actor.id, isActive: true };
    const merchant = await prisma.merchantPartner.findFirst({
      where: merchantWhere,
      select: { id: true },
    });

    if (!merchant) {
      return NextResponse.json({ error: "No active merchant found" }, { status: 404 });
    }

    // Regenerate QR code
    const newQrCode = `kartia:merchant:${merchant.id}:${Date.now()}`;
    await prisma.merchantPartner.update({
      where: { id: merchant.id },
      data: { qrCode: newQrCode },
    });

    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(newQrCode)}`;

    return NextResponse.json({
      qrCode: newQrCode,
      qrCodeUrl,
    });
  } catch (error) {
    console.error("Regenerate QR error:", error);
    return NextResponse.json({ error: "Failed to regenerate QR code" }, { status: 500 });
  }
}