import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Only students can submit work" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    const submissionUrl = typeof body.submissionUrl === "string" ? body.submissionUrl.trim() : "";
    let parsedUrl: URL;
    try { parsedUrl = new URL(submissionUrl); } catch { return NextResponse.json({ error: "Enter a valid HTTPS submission URL" }, { status: 400 }); }
    if (parsedUrl.protocol !== "https:" || submissionUrl.length > 2048) return NextResponse.json({ error: "Enter a valid HTTPS submission URL" }, { status: 400 });

    const event = await prisma.companyEvent.findUnique({ where: { id }, select: { status: true, startDate: true, endDate: true } });
    const now = new Date();
    if (!event || event.status !== "PUBLISHED" || event.startDate > now || event.endDate < now) return NextResponse.json({ error: "Event is not accepting submissions right now" }, { status: 400 });
    const changed = await prisma.eventParticipation.updateMany({
      where: { eventId: id, userId: actor.id, status: { in: ["REGISTERED", "SUBMITTED"] } },
      data: { submissionUrl, status: "SUBMITTED" },
    });
    if (!changed.count) return NextResponse.json({ error: "Register for this event before submitting" }, { status: 409 });
    const participation = await prisma.eventParticipation.findUniqueOrThrow({ where: { eventId_userId: { eventId: id, userId: actor.id } } });
    return NextResponse.json({ participation });
  } catch {
    return NextResponse.json({ error: "Failed to save submission" }, { status: 500 });
  }
}
