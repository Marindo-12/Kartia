import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

const statusLabels: Record<string, string> = {
  SUBMITTED: "Submitted",
  REVIEWING: "Under review",
  ACCEPTED: "Accepted",
  REJECTED: "Not selected",
};

export default async function ApplicationsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");

  const applications = await prisma.jobApplication.findMany({
    where: { studentId: actor.id },
    select: {
      id: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      jobOffer: { select: { id: true, title: true, type: true, isActive: true, company: { select: { name: true } } } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Kartati careers</p><h1 className="mt-1 text-3xl font-bold">My applications</h1><p className="mt-2 text-sm text-zinc-500">Track updates from the companies you applied to.</p></div>
      <a href="/jobs" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Browse jobs</a>
    </div>
    {applications.length === 0 ? <section className="rounded-2xl border border-dashed border-zinc-300 py-16 text-center dark:border-zinc-700"><p className="text-zinc-500">You haven’t applied to a job yet.</p><a href="/jobs" className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Explore job listings</a></section> : <section className="space-y-3">{applications.map((application) => <article key={application.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">{application.jobOffer.title}</h2><p className="mt-1 text-sm text-zinc-500">{application.jobOffer.company.name} · {application.jobOffer.type.replaceAll("_", " ")}{!application.jobOffer.isActive && " · Listing closed"}</p><p className="mt-2 text-xs text-zinc-500">Applied {application.createdAt.toLocaleDateString()} · Updated {application.updatedAt.toLocaleDateString()}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${application.status === "ACCEPTED" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : application.status === "REJECTED" ? "bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200" : "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200"}`}>{statusLabels[application.status] ?? application.status}</span></div></article>)}</section>}
  </main>;
}
