import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  const { id } = await params;

  try {
    if (actor.role === "STUDENT") {
    const application = await prisma.jobApplication.findUnique({
      where: { jobOfferId_studentId: { jobOfferId: id, studentId: actor.id } },
      select: { id: true, status: true, createdAt: true },
    });
    return NextResponse.json({ application });
    }
    if (actor.role !== "COMPANY" && actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const offer = await prisma.jobOffer.findFirst({
      where: { id, ...(actor.role === "ADMIN" ? {} : { company: { createdById: actor.id } }) },
      select: { id: true },
    });
    if (!offer) return NextResponse.json({ error: "Job offer not found" }, { status: 404 });
    const applications = await prisma.jobApplication.findMany({
      where: { jobOfferId: id },
      select: { id: true, applicantName: true, applicantEmail: true, coverLetter: true, status: true, createdAt: true, updatedAt: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ applications });
  } catch {
    return NextResponse.json({ error: "Could not load applications" }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "COMPANY" && actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    const allowedStatuses = ["REVIEWING", "ACCEPTED", "REJECTED"];
    if (typeof body.applicationId !== "string" || !body.applicationId || !allowedStatuses.includes(body.status)) {
      return NextResponse.json({ error: "Application and valid status are required" }, { status: 400 });
    }
    const application = await prisma.jobApplication.findFirst({
      where: { id: body.applicationId, jobOfferId: id, ...(actor.role === "ADMIN" ? {} : { jobOffer: { company: { createdById: actor.id } } }) },
      select: { id: true, status: true },
    });
    if (!application) return NextResponse.json({ error: "Application not found" }, { status: 404 });
    if (application.status === body.status) return NextResponse.json({ application });

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.jobApplication.update({ where: { id: application.id }, data: { status: body.status }, select: { id: true, status: true } });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "UPDATE", entityType: "JobApplication", entityId: application.id,
        oldValues: { status: application.status }, newValues: { status: result.status },
        reason: "Company updated job application status",
      } });
      return result;
    });
    return NextResponse.json({ application: updated });
  } catch {
    return NextResponse.json({ error: "Could not update application" }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    const coverLetter = typeof body.coverLetter === "string" ? body.coverLetter.trim() : "";
    if (coverLetter.length > 3000) return NextResponse.json({ error: "Cover letter must be 3,000 characters or fewer" }, { status: 400 });

    const [offer, student] = await Promise.all([
      prisma.jobOffer.findFirst({ where: { id, isActive: true, company: { isActive: true }, OR: [{ applicationDeadline: null }, { applicationDeadline: { gt: new Date() } }] }, select: { id: true } }),
      prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true } }),
    ]);
    if (!offer) return NextResponse.json({ error: "This job listing is closed or past its application deadline" }, { status: 404 });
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
