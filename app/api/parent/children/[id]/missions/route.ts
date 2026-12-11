import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStudentMissions } from "@/lib/missions";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  if (actor.role !== "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Verify child belongs to this parent
    const child = await prisma.user.findFirst({
      where: { id, parentId: actor.id },
      select: { id: true, name: true },
    });

    if (!child) {
      return NextResponse.json({ error: "Child not found" }, { status: 404 });
    }

    const missions = await getStudentMissions(child.id);

    return NextResponse.json({
      child: { id: child.id, name: child.name },
      missions,
    });
  } catch (error) {
    console.error("Parent child missions error:", error);
    return NextResponse.json({ error: "Failed to load missions" }, { status: 500 });
  }
}