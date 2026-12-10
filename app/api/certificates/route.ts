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

  const userRole = (session.user as SessionUser).role;
  const userId = (session.user as SessionUser).id;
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

  const userRole = (session.user as SessionUser).role;
  const userId = (session.user as SessionUser).id;
  const isAdmin = userRole === "ADMIN" || userRole === "TEACHER";

  try {
    const body = await request.json();
    const { title, fileUrl, points, userId: targetUserId } = body;

    if (typeof title !== "string" || !title.trim() || title.trim().length > 200 || typeof fileUrl !== "string" || !fileUrl.trim() || points === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (typeof points !== "number" || !Number.isSafeInteger(points) || points < 0 || points > 100) {
      return NextResponse.json({ error: "Points must be a whole number between 0 and 100" }, { status: 400 });
    }

    const finalUserId = isAdmin && targetUserId ? targetUserId : userId;
    if (isAdmin && targetUserId && typeof targetUserId !== "string") {
      return NextResponse.json({ error: "A valid student is required" }, { status: 400 });
    }
    const student = await prisma.user.findFirst({ where: { id: finalUserId, role: "STUDENT" }, select: { id: true } });
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

    const certificate = await prisma.certificate.create({
      data: {
        title: title.trim(),
        fileUrl: fileUrl.trim(),
        points,
        userId: finalUserId,
        verified: false,
      },
      include: { user: true },
    });

    return NextResponse.json({ certificate });
  } catch (error) {
    console.error("Create certificate error:", error);
    return NextResponse.json({ error: "Failed to create certificate" }, { status: 500 });
  }
}
