import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const application = await prisma.jobApplication.findUnique({
      where: { jobOfferId_studentId: { jobOfferId: id, studentId: actor.id } },
      select: { id: true, status: true, createdAt: true },
    });
    return NextResponse.json({ application });
  } catch {
    return NextResponse.json({ error: "Could not load application status" }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    const coverLetter = typeof body.coverLetter === "string" ? body.coverLetter.trim() : "";
    if (coverLetter.length > 3000) return NextResponse.json({ error: "Cover letter must be 3,000 characters or fewer" }, { status: 400 });

    const [offer, student] = await Promise.all([
      prisma.jobOffer.findFirst({ where: { id, isActive: true, company: { isActive: true } }, select: { id: true } }),
      prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true } }),
    ]);
    if (!offer) return NextResponse.json({ error: "This job listing is no longer accepting applications" }, { status: 404 });
    if (!student) return NextResponse.json({ error: "Student account not found" }, { status: 404 });

    const application = await prisma.jobApplication.create({
      data: {
        jobOfferId: offer.id,
        studentId: actor.id,
        applicantName: student.name,
        applicantEmail: student.email,
        coverLetter: coverLetter || null,
      },
      select: { id: true, status: true, createdAt: true },
    });
    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "You have already applied to this job" }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not submit your application" }, { status: 500 });
  }
}
