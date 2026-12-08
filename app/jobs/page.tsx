import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { JobsClient } from "./JobsClient";

export default async function JobsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role?: string };
  if (!["STUDENT", "COMPANY", "ADMIN"].includes(actor.role ?? "")) redirect("/dashboard");
  const managesOffers = actor.role === "COMPANY" || actor.role === "ADMIN";
  const [companies, offers] = await Promise.all([
    managesOffers ? prisma.company.findMany({
      where: { isActive: true, ...(actor.role === "ADMIN" ? {} : { createdById: actor.id }) },
      select: { id: true, name: true }, orderBy: { name: "asc" },
    }) : Promise.resolve([]),
    prisma.jobOffer.findMany({
      where: actor.role === "ADMIN" ? {} : actor.role === "COMPANY" ? { company: { createdById: actor.id } } : {
        isActive: true,
        company: { isActive: true },
        OR: [{ applicationDeadline: null }, { applicationDeadline: { gt: new Date() } }],
      },
      include: { company: { select: { id: true, name: true, website: true, contactEmail: true, logoUrl: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return <JobsClient initialOffers={offers} companies={companies} role={actor.role ?? "STUDENT"} />;
}
