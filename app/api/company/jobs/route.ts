import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseApplicationDeadline } from "@/lib/jobOffers";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const jobTypes = ["INTERNSHIP", "FULL_TIME", "PART_TIME", "APPRENTICESHIP"];

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (!["STUDENT", "COMPANY", "ADMIN"].includes(actor.role ?? "")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const where = actor.role === "ADMIN" ? {} : actor.role === "COMPANY" ? { company: { createdById: actor.id } } : {
    isActive: true,
    company: { isActive: true },
    OR: [{ applicationDeadline: null }, { applicationDeadline: { gt: new Date() } }],
  };
  try {
    const offers = await prisma.jobOffer.findMany({
      where,
      include: { company: { select: { id: true, name: true, website: true, contactEmail: true, logoUrl: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ offers });
  } catch {
    return NextResponse.json({ error: "Failed to load job offers" }, { status: 500 });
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
    const offerType = body.type;
    const location = typeof body.location === "string" ? body.location.trim() : "";
    const requirements = typeof body.requirements === "string" ? body.requirements.trim() : "";
    const applicationDeadline = parseApplicationDeadline(body.applicationDeadline);
    const salaryMin = body.salaryMin === null || body.salaryMin === "" || body.salaryMin === undefined ? null : body.salaryMin;
    const salaryMax = body.salaryMax === null || body.salaryMax === "" || body.salaryMax === undefined ? null : body.salaryMax;
    if (!title || title.length > 140 || !description || description.length > 5000 || !jobTypes.includes(offerType)) {
      return NextResponse.json({ error: "Title, description, and a valid job type are required" }, { status: 400 });
    }
    if ((salaryMin !== null && (!Number.isSafeInteger(salaryMin) || salaryMin < 0)) || (salaryMax !== null && (!Number.isSafeInteger(salaryMax) || salaryMax < 0)) || (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax)) {
      return NextResponse.json({ error: "Salary range is invalid" }, { status: 400 });
    }
    if (typeof body.remote !== "boolean" || typeof body.companyId !== "string" || !body.companyId || location.length > 200 || requirements.length > 4000) {
      return NextResponse.json({ error: "Company, work mode, or job details are invalid" }, { status: 400 });
    }
    if (applicationDeadline === undefined) return NextResponse.json({ error: "Application deadline is invalid" }, { status: 400 });
    const company = await prisma.company.findFirst({
      where: { id: body.companyId, isActive: true, ...(actor.role === "ADMIN" ? {} : { createdById: actor.id }) },
      select: { id: true },
    });
    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });
    const offer = await prisma.jobOffer.create({
      data: {
        companyId: company.id, title, description, type: offerType,
        location: location || null, remote: body.remote,
        salaryMin, salaryMax, requirements: requirements || null,
        applicationDeadline,
        isActive: true,
      },
    });
    return NextResponse.json({ offer }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create job offer" }, { status: 500 });
  }
}
