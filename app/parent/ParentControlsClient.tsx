"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { CardBlockButton } from "@/components/CardBlockButton";
import { CardReplacementRequestButton } from "@/components/CardReplacementRequestButton";
import { ReplacementRequestHistory } from "@/components/ReplacementRequestHistory";

type Child = { id: string; name: string; schoolLevel: string | null; points: number; spentToday: number; spentThisMonth: number; parentCompanyProfileConsent: boolean; cards: Array<{ id: string; blocked: boolean; hasPendingRequest?: boolean }> };
type Controls = { spendLimitDaily: number | null; spendLimitMonthly: number | null; blockedCategories: string[]; notifications: boolean };
type AbsenceAlert = { id: string; childName: string; status: string; courseName: string | null; createdAt: string };
type ReplacementRequest = { id: string; status: "PENDING" | "APPROVED" | "REJECTED"; reason: string | null; reviewNote: string | null; createdAt: string; reviewedAt: string | null; card: { id: string; uid: string; userId: string; user: { name: string } }; replacementCard: { id: string; uid: string } | null };
const categories = [
  ["BOOKS", "Books"], ["CREATIONS", "Creations"], ["SERVICES", "Services"], ["TICKETS", "Tickets"], ["OTHER", "Other"],
];

export function ParentControlsClient({ childAccounts, initialControls, absenceAlerts, replacementRequests }: { childAccounts: Child[]; initialControls: Controls; absenceAlerts: AbsenceAlert[]; replacementRequests: ReplacementRequest[] }) {
  const [daily, setDaily] = useState(initialControls.spendLimitDaily?.toString() ?? "");
  const [monthly, setMonthly] = useState(initialControls.spendLimitMonthly?.toString() ?? "");
  const [blocked, setBlocked] = useState(initialControls.blockedCategories);
  const [notifications, setNotifications] = useState(initialControls.notifications);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [consentBusy, setConsentBusy] = useState<string | null>(null);
  const totalToday = childAccounts.reduce((sum, child) => sum + child.spentToday, 0);
  const totalMonth = childAccounts.reduce((sum, child) => sum + child.spentThisMonth, 0);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const toLimit = (value: string) => value.trim() === "" ? null : Number(value);
    try {
      const response = await fetch("/api/parent/controls", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spendLimitDaily: toLimit(daily), spendLimitMonthly: toLimit(monthly), blockedCategories: blocked, notifications }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save controls");
      setMessage("Household controls saved.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save controls"); }
    finally { setBusy(false); }
  }

  function toggleCategory(category: string) {
    setBlocked((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category]);
  }

  async function toggleTalentApproval(child: Child) {
    setConsentBusy(child.id); setMessage("");
    try {
      const response = await fetch(`/api/parent/children/${child.id}/talent-consent`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: !child.parentCompanyProfileConsent }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update approval");
      window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update approval"); }
    finally { setConsentBusy(null); }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Family account</p><h1 className="mt-1 text-3xl font-bold text-zinc-900 dark:text-white">Parent controls</h1><p className="mt-2 text-zinc-500 dark:text-zinc-400">Set a shared points budget and block store categories for your linked children.</p></div>
        <Link href="/dashboard" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-600">Dashboard</Link>
      </div>

      {childAccounts.length === 0 ? <section className="rounded-2xl border border-dashed border-zinc-300 px-6 py-14 text-center dark:border-zinc-700"><h2 className="text-lg font-semibold">No child accounts linked</h2><p className="mt-2 text-sm text-zinc-500">Ask your school administrator to link your child account to this parent account.</p></section> : <>
        <section className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"><p className="text-sm text-zinc-500">Household spent today</p><p className="mt-1 text-2xl font-bold">{totalToday.toLocaleString()} pts{daily ? <span className="text-base font-medium text-zinc-500"> / {Number(daily).toLocaleString()}</span> : null}</p></div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"><p className="text-sm text-zinc-500">Household spent this month</p><p className="mt-1 text-2xl font-bold">{totalMonth.toLocaleString()} pts{monthly ? <span className="text-base font-medium text-zinc-500"> / {Number(monthly).toLocaleString()}</span> : null}</p></div>
        </section>

        <section className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/40">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-amber-950 dark:text-amber-100">Absence alerts</h2><p className="mt-1 text-sm text-amber-900/70 dark:text-amber-200/70">Recent absence records for your linked children, from the last 14 days.</p></div><span className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-zinc-900 dark:text-amber-200">{notifications ? `${absenceAlerts.length} recent` : "Alerts paused"}</span></div>
          {!notifications ? <p className="mt-4 text-sm text-amber-900 dark:text-amber-200">In-app absence alerts are paused. Turn them on in household rules to see them here.</p> : absenceAlerts.length === 0 ? <p className="mt-4 text-sm text-amber-900 dark:text-amber-200">No absences recorded in this period.</p> : <ul className="mt-4 divide-y divide-amber-200 dark:divide-amber-900">{absenceAlerts.map((alert) => <li key={alert.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><div><span className="font-semibold text-amber-950 dark:text-amber-100">{alert.childName}</span><span className="ml-2 text-amber-900 dark:text-amber-200">{alert.status === "JUSTIFIED" ? "Justified absence" : "Absence recorded"}</span><span className="ml-2 text-amber-900/70 dark:text-amber-200/70">{alert.courseName || "School day"}</span></div><time className="text-amber-900/70 dark:text-amber-200/70">{new Date(alert.createdAt).toLocaleString()}</time></li>)}</ul>}
        </section>

        <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800">
          <h2 className="text-lg font-semibold">Linked children</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">{childAccounts.map((child) => <article key={child.id} className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900"><div className="flex justify-between gap-3"><div><h3 className="font-semibold">{child.name}</h3><p className="text-sm text-zinc-500">{child.schoolLevel ?? "School level not set"}</p></div><p className="text-right text-sm"><span className="block text-lg font-bold">{child.points.toLocaleString()}</span><span className="text-zinc-500">points</span></p></div><div className="mt-3 flex gap-5 text-xs text-zinc-500"><span>Today: {child.spentToday.toLocaleString()} pts</span><span>This month: {child.spentThisMonth.toLocaleString()} pts</span></div>{child.cards.length > 0 && <div className="mt-4 border-t border-zinc-200 pt-3 dark:border-zinc-700"><h4 className="mb-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300">Student cards</h4><ul className="space-y-2">{child.cards.map((card) => <li key={card.id} className="flex justify-end gap-2"><CardBlockButton cardId={card.id} blocked={card.blocked} /><CardReplacementRequestButton cardId={card.id} blocked={card.blocked} hasPendingRequest={card.hasPendingRequest} /></li>)}</ul></div>}<div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-700"><span className="text-xs text-zinc-600 dark:text-zinc-300">Company profile approval: {child.parentCompanyProfileConsent ? "Approved" : "Not approved"}</span><button type="button" disabled={consentBusy === child.id} onClick={() => toggleTalentApproval(child)} className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 dark:border-zinc-600">{consentBusy === child.id ? "Saving…" : child.parentCompanyProfileConsent ? "Revoke approval" : "Approve sharing"}</button></div></article>)}</div>
        </section>

        <form onSubmit={save} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800">
          <h2 className="text-lg font-semibold">Household spending rules</h2><p className="mt-1 text-sm text-zinc-500">Limits count store and vendor-terminal payments made by all linked children.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Daily limit (points)<input type="number" min="0" max="1000000" step="1" value={daily} onChange={(event) => setDaily(event.target.value)} placeholder="No limit" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label><label className="text-sm font-medium">Monthly limit (points)<input type="number" min="0" max="1000000" step="1" value={monthly} onChange={(event) => setMonthly(event.target.value)} placeholder="No limit" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label></div>
          <fieldset className="mt-6"><legend className="text-sm font-medium">Blocked store categories</legend><div className="mt-3 flex flex-wrap gap-3">{categories.map(([value, label]) => <label key={value} className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700"><input type="checkbox" checked={blocked.includes(value)} onChange={() => toggleCategory(value)} />{label}</label>)}</div></fieldset>
          <label className="mt-5 flex items-start gap-3 text-sm"><input type="checkbox" checked={notifications} onChange={(event) => setNotifications(event.target.checked)} className="mt-0.5" /><span><span className="font-medium">Show in-app absence alerts</span><span className="mt-0.5 block text-zinc-500">Alerts appear on this page when an absence is recorded. This does not send email or SMS.</span></span></label>
          <div className="mt-6 flex flex-wrap items-center gap-3"><button disabled={busy || childAccounts.length === 0} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save controls"}</button>{message && <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">{message}</p>}</div>
        </form>

        {replacementRequests.length > 0 && (
          <div className="mt-6">
            <ReplacementRequestHistory requests={replacementRequests} />
          </div>
        )}
      </>}
    </main>
  );
}
