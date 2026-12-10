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

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if ((session.user as SessionUser).role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const accessPoints = await prisma.accessPoint.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { accessLogs: true } } } });
    return NextResponse.json({ accessPoints });
  } catch {
    return NextResponse.json({ error: "Failed to load access points" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if ((session.user as SessionUser).role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const location = typeof body.location === "string" ? body.location.trim() : "";
    const readerId = typeof body.readerId === "string" ? body.readerId.trim() : "";
    if (!name || name.length > 120 || !accessTypes.includes(body.type)) {
      return NextResponse.json({ error: "Name and valid access point type are required" }, { status: 400 });
    }
    if (location.length > 200 || readerId.length > 120) return NextResponse.json({ error: "Location or reader ID is too long" }, { status: 400 });
    const requiredRole = body.requiredRole === "" ? null : body.requiredRole ?? null;
    if (requiredRole !== null && !Object.values(Role).includes(requiredRole)) {
      return NextResponse.json({ error: "Choose a valid required role" }, { status: 400 });
    }
    const actor = session.user as SessionUser;
    const accessPoint = await prisma.$transaction(async (tx) => {
      const created = await tx.accessPoint.create({
        data: { name, type: body.type, location: location || null, readerId: readerId || null, requiredRole, metadata: { source: "admin" } },
      });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "CREATE", entityType: "AccessPoint", entityId: created.id,
        newValues: { name, type: created.type, location: created.location, requiredRole }, reason: "Admin created campus access point",
      } });
      return created;
    });
    return NextResponse.json({ accessPoint }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create access point" }, { status: 500 });
  }
}
