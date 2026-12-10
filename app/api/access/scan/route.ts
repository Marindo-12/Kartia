import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const scannerRoles = ["TEACHER", "VENDOR", "ADMIN"];
function roleAllowed(userRole: string, requiredRole: string | null) {
  if (!requiredRole || userRole === "ADMIN" || userRole === requiredRole) return true;
  return requiredRole === "STUDENT" && userRole === "TEACHER";
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (!scannerRoles.includes(actor.role ?? "")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    const accessPointId = typeof body.accessPointId === "string" ? body.accessPointId : "";
    const cardUid = typeof body.cardUid === "string" ? body.cardUid.trim() : "";
    if (!accessPointId || !cardUid || cardUid.length > 120) return NextResponse.json({ error: "Access point and card UID are required" }, { status: 400 });

    const decision = await prisma.$transaction(async (tx) => {
      const [accessPoint, card] = await Promise.all([
        tx.accessPoint.findUnique({ where: { id: accessPointId } }),
        tx.card.findUnique({ where: { uid: cardUid }, include: { user: { select: { id: true, name: true, role: true } } } }),
      ]);
      if (!accessPoint) throw new Error("Access point not found");
      if (!card) throw new Error("Card not found");

      let granted = true;
      let reason: string | null = null;
      if (card.blocked) { granted = false; reason = "CARD_BLOCKED"; }
      else if (!accessPoint.isActive) { granted = false; reason = "ACCESS_POINT_INACTIVE"; }
      else if (!roleAllowed(card.user.role, accessPoint.requiredRole)) { granted = false; reason = "ROLE_NOT_ALLOWED"; }

      const log = await tx.accessLog.create({
        data: {
          accessPointId, userId: card.userId, cardUid, granted, reason,
          metadata: { scannedById: actor.id, readerId: accessPoint.readerId },
        },
      });
      return { granted, reason, log, studentName: card.user.name, accessPoint: accessPoint.name };
    });
    return NextResponse.json(decision, { status: decision.granted ? 200 : 403 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Access scan failed";
    const status = message === "Card not found" || message === "Access point not found" ? 404 : 500;
    return NextResponse.json({ granted: false, error: message }, { status });
  }
}
