import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as any).role;
  const userId = (session.user as any).id;
  const isAdmin = userRole === "ADMIN" || userRole === "TEACHER";

  const certificates = await prisma.certificate.findMany({
    where: isAdmin ? {} : { userId },
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ certificates });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as any).role;
  const userId = (session.user as any).id;
  const isAdmin = userRole === "ADMIN" || userRole === "TEACHER";

  try {
    const body = await request.json();
    const { title, fileUrl, points, userId: targetUserId } = body;

    if (!title || !fileUrl || points === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const finalUserId = isAdmin && targetUserId ? targetUserId : userId;

    const certificate = await prisma.certificate.create({
      data: {
        title,
        fileUrl,
        points,
        userId: finalUserId,
        verified: isAdmin, // Auto-verify if admin/teacher creates it
      },
      include: { user: true },
    });

    return NextResponse.json({ certificate });
  } catch (error) {
    console.error("Create certificate error:", error);
    return NextResponse.json({ error: "Failed to create certificate" }, { status: 500 });
  }
}