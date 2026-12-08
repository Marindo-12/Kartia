import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function CompanyTalentPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "COMPANY") redirect("/dashboard");
  const companyCount = await prisma.company.count({ where: { createdById: actor.id, isActive: true } });
  if (!companyCount) redirect("/dashboard");

  const adultCutoff = new Date();
  adultCutoff.setFullYear(adultCutoff.getFullYear() - 18);
  const profiles = await prisma.user.findMany({
    where: {
      role: "STUDENT", companyProfileConsent: true,
      OR: [
        { birthDate: { lte: adultCutoff } },
        { parentId: { not: null }, parentCompanyProfileConsent: true },
      ],
    },
    select: {
      name: true, schoolLevel: true, meritScore: true, level: true,
      certificates: { where: { verified: true }, select: { id: true, title: true, issuedBy: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 10 },
    },
    orderBy: [{ meritScore: "desc" }, { name: "asc" }], take: 100,
  });

  return <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Consent based access</p><h1 className="mt-1 text-3xl font-bold">Opted-in student profiles</h1><p className="mt-2 text-sm text-zinc-500">Only students who enabled sharing appear here. Minors and students with unknown age also need parent approval.</p></div><div className="flex gap-2"><a href="/jobs" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Jobs</a><a href="/dashboard" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Dashboard</a></div></div>
    {profiles.length === 0 ? <div className="rounded-2xl border border-dashed border-zinc-300 py-16 text-center text-zinc-500 dark:border-zinc-700">No students have opted in yet.</div> : <div className="grid gap-4 md:grid-cols-2">{profiles.map((profile, index) => <article key={`${profile.name}-${index}`} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"><div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold">{profile.name}</h2><p className="text-sm text-zinc-500">{profile.schoolLevel ?? "School level not listed"}</p></div><div className="text-right"><p className="font-semibold">{profile.level}</p><p className="text-sm text-zinc-500">{profile.meritScore.toLocaleString()} merit</p></div></div><div className="mt-4 border-t border-zinc-100 pt-3 dark:border-zinc-700"><h3 className="text-sm font-semibold">Verified certificates</h3>{profile.certificates.length ? <ul className="mt-2 space-y-1 text-sm text-zinc-600 dark:text-zinc-300">{profile.certificates.map((certificate) => <li key={certificate.id}>{certificate.title}{certificate.issuedBy ? ` · ${certificate.issuedBy}` : ""}</li>)}</ul> : <p className="mt-2 text-sm text-zinc-500">No verified certificates listed.</p>}</div></article>)}</div>}
  </main>;
}
