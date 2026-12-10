import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const accessTypes = ["DOOR", "LIBRARY", "PRINTER", "SPORTS", "DORMITORY", "CAFETERIA", "BUS"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    const current = await prisma.accessPoint.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Access point not found" }, { status: 404 });
    const data: { name?: string; type?: string; location?: string | null; readerId?: string | null; requiredRole?: string | null; isActive?: boolean } = {};
    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 120) return NextResponse.json({ error: "Name must be 1 to 120 characters" }, { status: 400 });
      data.name = body.name.trim();
    }
    if (body.type !== undefined) {
      if (typeof body.type !== "string" || !accessTypes.includes(body.type)) return NextResponse.json({ error: "Invalid access point type" }, { status: 400 });
      data.type = body.type;
    }
    if (body.location !== undefined) {
      if (body.location !== null && (typeof body.location !== "string" || body.location.trim().length > 200)) return NextResponse.json({ error: "Location is invalid" }, { status: 400 });
      data.location = typeof body.location === "string" && body.location.trim() ? body.location.trim() : null;
    }
    if (body.readerId !== undefined) {
      if (body.readerId !== null && (typeof body.readerId !== "string" || body.readerId.trim().length > 120)) return NextResponse.json({ error: "Reader ID is invalid" }, { status: 400 });
      data.readerId = typeof body.readerId === "string" && body.readerId.trim() ? body.readerId.trim() : null;
    }
    if (body.requiredRole !== undefined) {
      if (body.requiredRole !== null && body.requiredRole !== "" && (typeof body.requiredRole !== "string" || !Object.values(Role).includes(body.requiredRole as Role))) return NextResponse.json({ error: "Invalid required role" }, { status: 400 });
      data.requiredRole = body.requiredRole || null;
    }
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") return NextResponse.json({ error: "isActive must be true or false" }, { status: 400 });
      data.isActive = body.isActive;
    }
    if (Object.keys(data).length === 0) return NextResponse.json({ error: "No changes supplied" }, { status: 400 });

    const accessPoint = await prisma.$transaction(async (tx) => {
      const updated = await tx.accessPoint.update({ where: { id }, data });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "UPDATE", entityType: "AccessPoint", entityId: id,
        oldValues: { name: current.name, type: current.type, location: current.location, readerId: current.readerId, requiredRole: current.requiredRole, isActive: current.isActive },
        newValues: data, reason: "Admin updated campus access point",
      } });
      return updated;
    });
    return NextResponse.json({ accessPoint });
  } catch {
    return NextResponse.json({ error: "Failed to update access point" }, { status: 500 });
  }
}
