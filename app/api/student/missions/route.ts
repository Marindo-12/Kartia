import { auth } from "@/lib/auth";
import { getStudentMissions } from "@/lib/missions";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    return NextResponse.json({ missions: await getStudentMissions(actor.id) });
  } catch {
    return NextResponse.json({ error: "Failed to load missions" }, { status: 500 });
  }
}
