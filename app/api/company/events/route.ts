import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { validatePrizePool } from "@/lib/companyPrizePool";
import { getStudentEventAudienceTargets } from "@/lib/eventAudience";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const eventTypes = ["HACKATHON", "CHALLENGE", "QUIZ", "PROJECT_CONTEST", "WORKSHOP"];
const audiences = ["ALL", "UNIVERSITY", "HIGH_SCHOOL"];

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (!["STUDENT", "COMPANY", "ADMIN"].includes(actor.role ?? "")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    let where: Prisma.CompanyEventWhereInput;
    if (actor.role === "ADMIN") where = {};
    else if (actor.role === "COMPANY") where = { company: { createdById: actor.id } };
    else {
      const student = await prisma.user.findUnique({ where: { id: actor.id }, select: { schoolLevel: true } });
      if (!student) return NextResponse.json({ error: "Student account not found" }, { status: 404 });
      where = {
        AND: [
          { OR: [
            { status: "PUBLISHED", endDate: { gte: new Date() } },
            { status: "CANCELLED", participations: { some: { userId: actor.id } } },
          ] },
          { OR: getStudentEventAudienceTargets(student.schoolLevel).map((targetAudience) => ({ targetAudience })) },
        ],
      };
    }
    const events = await prisma.companyEvent.findMany({
      where,
      include: {
        company: { select: { id: true, name: true, logoUrl: true } },
        _count: { select: { participations: true } },
        participations: { where: { userId: actor.id }, select: { id: true, status: true, submissionUrl: true, awardedPoints: true } },
      },
      orderBy: { startDate: "asc" },
    });
    return NextResponse.json({ events });
  } catch {
    return NextResponse.json({ error: "Failed to load events" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "COMPANY" && actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);
    const eventType = body.eventType;
    const audience = body.targetAudience ?? "ALL";
    const budgetMAD = body.budgetMAD;
    if (!body.companyId || !title || !description || title.length > 140 || description.length > 5000) {
      return NextResponse.json({ error: "Company, title, and description are required" }, { status: 400 });
    }
    if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime()) || endDate <= startDate) {
      return NextResponse.json({ error: "Event dates are invalid" }, { status: 400 });
    }
    if (!eventTypes.includes(eventType) || !audiences.includes(audience) || !Number.isSafeInteger(budgetMAD) || budgetMAD < 0) {
      return NextResponse.json({ error: "Event type, audience, or budget is invalid" }, { status: 400 });
    }
    const maxParticipants = body.maxParticipants ?? null;
    if (maxParticipants !== null && (!Number.isSafeInteger(maxParticipants) || maxParticipants < 1 || maxParticipants > 500)) {
      return NextResponse.json({ error: "Participant limit must be between 1 and 500" }, { status: 400 });
    }
    const parsedPrizePool = body.prizePool === undefined ? undefined : validatePrizePool(body.prizePool);
    if (body.prizePool !== undefined && !parsedPrizePool) return NextResponse.json({ error: "Prize tiers exceed the allowed point limits or are invalid" }, { status: 400 });
    const prizePool = parsedPrizePool ?? undefined;
    const company = await prisma.company.findFirst({
      where: { id: body.companyId, isActive: true, ...(actor.role === "ADMIN" ? {} : { createdById: actor.id }) },
      select: { id: true },
    });
    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });

    const event = await prisma.companyEvent.create({
      data: {
        companyId: company.id, title, description, eventType, startDate, endDate,
        targetAudience: audience, maxParticipants, budgetMAD,
        status: "DRAFT",
        prizePool,
      },
    });
    return NextResponse.json({ event }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create event" }, { status: 500 });
  }
}
