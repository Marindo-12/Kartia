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

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "COMPANY" && actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "A valid job update is required" }, { status: 400 });
    }
    const where = { id, ...(actor.role === "ADMIN" ? {} : { company: { createdById: actor.id } }) };
    const existing = await prisma.jobOffer.findFirst({ where });
    if (!existing) return NextResponse.json({ error: "Job offer not found" }, { status: 404 });

    let data: { isActive?: boolean; title?: string; description?: string; type?: string; location?: string | null; remote?: boolean; salaryMin?: number | null; salaryMax?: number | null; requirements?: string | null; applicationDeadline?: Date | null };
    let reason: string;
    if (Object.keys(body).length === 1 && typeof body.isActive === "boolean") {
      data = { isActive: body.isActive };
      reason = body.isActive ? "Company reopened job offer" : "Company closed job offer";
    } else {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const description = typeof body.description === "string" ? body.description.trim() : "";
      const type = body.type;
      const location = typeof body.location === "string" ? body.location.trim() : "";
      const requirements = typeof body.requirements === "string" ? body.requirements.trim() : "";
      const applicationDeadline = parseApplicationDeadline(body.applicationDeadline);
      const salaryMin = body.salaryMin === null || body.salaryMin === "" ? null : body.salaryMin;
      const salaryMax = body.salaryMax === null || body.salaryMax === "" ? null : body.salaryMax;

      if (!title || title.length > 140 || !description || description.length > 5000 || !jobTypes.includes(type)) {
        return NextResponse.json({ error: "Title, description, and a valid job type are required" }, { status: 400 });
      }
      if (typeof body.remote !== "boolean" || location.length > 200 || requirements.length > 4000) {
        return NextResponse.json({ error: "Work mode or job details are invalid" }, { status: 400 });
      }
      if (applicationDeadline === undefined) return NextResponse.json({ error: "Application deadline is invalid" }, { status: 400 });
      if ((salaryMin !== null && (!Number.isSafeInteger(salaryMin) || salaryMin < 0)) || (salaryMax !== null && (!Number.isSafeInteger(salaryMax) || salaryMax < 0)) || (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax)) {
        return NextResponse.json({ error: "Salary range is invalid" }, { status: 400 });
      }
      data = { title, description, type, location: location || null, remote: body.remote, salaryMin, salaryMax, requirements: requirements || null, applicationDeadline };
      reason = "Company edited job offer details";
    }

    const updated = await prisma.$transaction(async (tx) => {
      const offer = await tx.jobOffer.update({ where: { id }, data });
      await tx.auditLog.create({ data: {
        actorId: actor.id, action: "UPDATE", entityType: "JobOffer", entityId: id,
        oldValues: { title: existing.title, description: existing.description, type: existing.type, location: existing.location, remote: existing.remote, salaryMin: existing.salaryMin, salaryMax: existing.salaryMax, requirements: existing.requirements, applicationDeadline: existing.applicationDeadline, isActive: existing.isActive },
        newValues: data,
        reason,
      } });
      return offer;
    });
    return NextResponse.json({ offer: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update job offer" }, { status: 500 });
  }
}
