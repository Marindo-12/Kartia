import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { EventsClient } from "./EventsClient";

export default async function EventsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role?: string };
  if (!["STUDENT", "COMPANY", "ADMIN"].includes(actor.role ?? "")) redirect("/dashboard");

  const isManager = actor.role === "COMPANY" || actor.role === "ADMIN";
  const [student, companies, events] = await Promise.all([
    actor.role === "STUDENT" ? prisma.user.findUnique({ where: { id: actor.id }, select: { schoolLevel: true } }) : Promise.resolve(null),
    isManager ? prisma.company.findMany({
      where: { isActive: true, ...(actor.role === "ADMIN" ? {} : { createdById: actor.id }) },
      select: { id: true, name: true }, orderBy: { name: "asc" },
    }) : Promise.resolve([]),
    prisma.companyEvent.findMany({
      where: isManager
        ? actor.role === "ADMIN" ? {} : { company: { createdById: actor.id } }
        : {
          OR: [
            { status: "PUBLISHED", endDate: { gte: new Date() } },
            { status: "CANCELLED", participations: { some: { userId: actor.id } } },
          ],
        },
      include: {
        company: { select: { id: true, name: true, logoUrl: true } },
        _count: { select: { participations: true } },
        participations: { where: { userId: actor.id }, select: { id: true, status: true, submissionUrl: true, awardedPoints: true } },
      },
      orderBy: { startDate: "asc" },
    }),
  ]);
  const eligibleEvents = actor.role !== "STUDENT" ? events : events.filter((event) =>
    event.targetAudience === "ALL" || !event.targetAudience ||
    (event.targetAudience === "UNIVERSITY" && student?.schoolLevel === "UNIVERSITY") ||
    (event.targetAudience === "HIGH_SCHOOL" && ["HIGH", "MIDDLE"].includes(student?.schoolLevel ?? ""))
  );

  return <EventsClient initialEvents={eligibleEvents} companies={companies} role={actor.role ?? "STUDENT"} />;
}
