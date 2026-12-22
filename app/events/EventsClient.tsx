"use client";

import { FormEvent, useState } from "react";

type EventRow = {
  id: string;
  companyId: string;
  title: string;
  description: string | null;
  eventType: string;
  startDate: string | Date;
  endDate: string | Date;
  targetAudience: string | null;
  maxParticipants: number | null;
  status: string;
  prizePool: unknown;
  company: { id: string; name: string; logoUrl?: string | null };
  _count: { participations: number };
  participations: Array<{ id: string; status: string; submissionUrl: string | null; awardedPoints: number }>;
};
type CompanyChoice = { id: string; name: string };
type Participant = { userId: string; user: { name: string; schoolLevel: string | null }; status: string; submissionUrl: string | null; rank: number | null };

export function EventsClient({ initialEvents, companies, role }: { initialEvents: EventRow[]; companies: CompanyChoice[]; role: string }) {
  const [events, setEvents] = useState(initialEvents);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [participants, setParticipants] = useState<Record<string, Participant[]>>({});
  const [ranks, setRanks] = useState<Record<string, Record<string, string>>>({});
  const canManage = role === "COMPANY" || role === "ADMIN";

  async function callApi(url: string, method: string, body?: unknown) {
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  async function createEvent(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setBusy(true); setNotice("");
    const formElement = formEvent.currentTarget;
    const form = new FormData(formElement);
    const points = (name: string) => Math.max(0, Number(form.get(name)) || 0);
    try {
      const data = await callApi("/api/company/events", "POST", {
        companyId: form.get("companyId"), title: form.get("title"), description: form.get("description"),
        eventType: form.get("eventType"), startDate: form.get("startDate"), endDate: form.get("endDate"),
        targetAudience: form.get("targetAudience"), maxParticipants: form.get("maxParticipants") ? Number(form.get("maxParticipants")) : null,
        budgetMAD: Number(form.get("budgetMAD")) || 0,
        prizePool: { "1st": { points: points("firstPoints") }, "2nd": { points: points("secondPoints") }, "3rd": { points: points("thirdPoints") }, participants: { points: points("participantPoints") } },
      });
      setEvents((current) => [...current, { ...data.event, company: companies.find((company) => company.id === data.event.companyId)!, _count: { participations: 0 }, participations: [] }]);
      formElement.reset();
      setNotice("Draft created. Review it below and publish when it is ready.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not create event"); }
    finally { setBusy(false); }
  }

  async function updateStatus(event: EventRow, status: "PUBLISHED" | "CANCELLED") {
    if (status === "CANCELLED" && !window.confirm(event.status === "DRAFT" ? "Cancel this draft event?" : "Cancel this published event? Registered students will see that it was cancelled.")) return;
    setBusy(true); setNotice("");
    try {
      const data = await callApi(`/api/company/events/${event.id}`, "PATCH", { status });
      setEvents((current) => current.map((item) => item.id === event.id ? { ...item, ...data.event } : item));
      setNotice(status === "PUBLISHED" ? "Event published." : event.status === "DRAFT" ? "Draft cancelled." : "Event cancelled. Registered students can see the cancellation.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not update event"); }
    finally { setBusy(false); }
  }

  async function register(event: EventRow) {
    setBusy(true); setNotice("");
    try {
      await callApi(`/api/company/events/${event.id}/participate`, "POST", {});
      window.location.reload();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not register"); }
    finally { setBusy(false); }
  }

  async function withdraw(event: EventRow) {
    if (!window.confirm("Withdraw your registration? You can register again before the event starts.")) return;
    setBusy(true); setNotice("");
    try {
      await callApi(`/api/company/events/${event.id}/participate`, "DELETE");
      setEvents((current) => current.map((item) => item.id === event.id
        ? { ...item, _count: { participations: Math.max(0, item._count.participations - 1) }, participations: [] }
        : item));
      setNotice("Registration withdrawn. You can register again before the event starts.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not withdraw registration"); }
    finally { setBusy(false); }
  }

  async function submit(event: EventRow, formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setBusy(true); setNotice("");
    const submissionUrl = new FormData(formEvent.currentTarget).get("submissionUrl");
    try {
      await callApi(`/api/company/events/${event.id}/submit`, "POST", { submissionUrl });
      window.location.reload();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not submit work"); }
    finally { setBusy(false); }
  }

  async function loadParticipants(event: EventRow) {
    try {
      const data = await callApi(`/api/company/events/${event.id}/participants`, "GET");
      setParticipants((current) => ({ ...current, [event.id]: data.participants }));
      setRanks((current) => ({ ...current, [event.id]: current[event.id] ?? {} }));
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not load participants"); }
  }

  async function award(event: EventRow) {
    const rows = participants[event.id] ?? [];
    const decisions = rows.map((participant) => ({ userId: participant.userId, ...(ranks[event.id]?.[participant.userId] ? { rank: Number(ranks[event.id][participant.userId]) } : {}) }));
    const confirmMessage = decisions.length === 0
      ? "Complete this event without participants?"
      : `Award prizes to all ${decisions.length} participants and complete this event?`;
    if (!window.confirm(confirmMessage)) return;
    setBusy(true); setNotice("");
    try {
      await callApi(`/api/company/events/${event.id}/award`, "POST", { awards: decisions });
      setEvents((current) => current.map((item) => item.id === event.id ? { ...item, status: "COMPLETED" } : item));
      setNotice(decisions.length ? "Awards issued and event completed." : "Event completed with no participants.");
      await loadParticipants({ ...event, status: "COMPLETED" });
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not issue awards"); }
    finally { setBusy(false); }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Kartati challenges</p><h1 className="mt-1 text-3xl font-bold text-zinc-900 dark:text-white">Events & challenges</h1><p className="mt-2 text-zinc-500 dark:text-zinc-400">Join company events, share your work, and earn verified rewards.</p></div>
        <div className="flex gap-2"><a className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-200" href="/jobs">Jobs</a><a className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-200" href="/dashboard">Dashboard</a></div>
      </div>

      {notice && <div role="status" className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">{notice}</div>}

      {canManage && companies.length > 0 && <section className="mb-8 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Create a challenge</h2>
        <p className="mb-5 mt-1 text-sm text-zinc-500">New challenges start as drafts. Add prize points before publishing.</p>
        <form onSubmit={createEvent} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-zinc-600 dark:text-zinc-300">Company<select name="companyId" required className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900">{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></label>
          <label className="text-sm text-zinc-600 dark:text-zinc-300">Title<input name="title" required maxLength={140} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <label className="text-sm text-zinc-600 dark:text-zinc-300">Event type<select name="eventType" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900">{["HACKATHON", "CHALLENGE", "QUIZ", "PROJECT_CONTEST", "WORKSHOP"].map((type) => <option key={type}>{type}</option>)}</select></label>
          <label className="text-sm text-zinc-600 dark:text-zinc-300">Audience<select name="targetAudience" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900"><option>ALL</option><option>UNIVERSITY</option><option>HIGH_SCHOOL</option></select></label>
          <label className="text-sm text-zinc-600 dark:text-zinc-300">Starts<input name="startDate" type="datetime-local" required className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <label className="text-sm text-zinc-600 dark:text-zinc-300">Ends<input name="endDate" type="datetime-local" required className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <label className="text-sm text-zinc-600 dark:text-zinc-300">Participant limit<input name="maxParticipants" type="number" min="1" max="500" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <label className="text-sm text-zinc-600 dark:text-zinc-300">Campaign budget (MAD)<input name="budgetMAD" type="number" min="0" required defaultValue="0" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <label className="text-sm text-zinc-600 dark:text-zinc-300 md:col-span-2">Description<textarea name="description" required maxLength={5000} rows={3} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <div className="grid grid-cols-2 gap-3 md:col-span-2 md:grid-cols-4">{[["firstPoints", "1st place points", 1000], ["secondPoints", "2nd place points", 600], ["thirdPoints", "3rd place points", 300], ["participantPoints", "Participant points", 50]].map(([name, label, maximum]) => <label key={String(name)} className="text-sm text-zinc-600 dark:text-zinc-300">{label}<input name={String(name)} type="number" min="0" max={maximum} step="1" defaultValue="0" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>)}</div>
          <div className="md:col-span-2"><button disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Create draft"}</button></div>
        </form>
      </section>}

      <section className="space-y-4">{events.length === 0 ? <div className="rounded-2xl border border-dashed border-zinc-300 py-16 text-center text-zinc-500 dark:border-zinc-700">No events are available right now.</div> : events.map((event) => {
        const ownParticipation = event.participations[0];
        const isFinished = new Date(event.endDate) < new Date();
        const hasNotStarted = new Date(event.startDate) > new Date();
        return <article key={event.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800">
          <div className="flex flex-wrap justify-between gap-4"><div className="max-w-3xl"><div className="mb-2 flex flex-wrap gap-2"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">{event.eventType.replaceAll("_", " ")}</span><span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600 dark:bg-zinc-700 dark:text-zinc-200">{event.status}</span></div><h2 className="text-xl font-bold text-zinc-900 dark:text-white">{event.title}</h2><p className="mt-1 text-sm text-zinc-500">{event.company.name} · {event.targetAudience ?? "All students"}</p><p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">{event.description}</p><p className="mt-3 text-sm text-zinc-500">{new Date(event.startDate).toLocaleString()} – {new Date(event.endDate).toLocaleString()} · {event._count.participations} / {event.maxParticipants ?? 500} participants</p></div>
            <div className="flex flex-col items-start gap-2">{role === "STUDENT" && event.status === "PUBLISHED" && !ownParticipation && <button disabled={busy || isFinished} onClick={() => register(event)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Register</button>}{role === "STUDENT" && ownParticipation && <><span className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">{ownParticipation.status}{ownParticipation.awardedPoints > 0 ? ` · ${ownParticipation.awardedPoints} pts` : ""}</span>{event.status === "PUBLISHED" && hasNotStarted && <button disabled={busy} onClick={() => withdraw(event)} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm disabled:opacity-50 dark:border-zinc-600">Withdraw registration</button>}</>}{canManage && event.status === "DRAFT" && <><button disabled={busy} onClick={() => updateStatus(event, "PUBLISHED")} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Publish</button><button disabled={busy} onClick={() => updateStatus(event, "CANCELLED")} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm">Cancel draft</button></>}{canManage && event.status === "PUBLISHED" && <><button onClick={() => loadParticipants(event)} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm">Review participants</button><button disabled={busy} onClick={() => updateStatus(event, "CANCELLED")} className="rounded-lg border border-rose-300 px-4 py-2 text-sm text-rose-700 disabled:opacity-50 dark:border-rose-900 dark:text-rose-300">Cancel event</button></>}{canManage && event.status === "COMPLETED" && <button onClick={() => loadParticipants(event)} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm">Review participants</button>}</div>
          </div>
          {role === "STUDENT" && ownParticipation && event.status === "PUBLISHED" && <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-700">{hasNotStarted ? <p className="text-sm text-zinc-500">Submissions open when the event starts.</p> : isFinished ? <p className="text-sm text-zinc-500">Submissions are closed.</p> : <form onSubmit={(e) => submit(event, e)} className="flex flex-wrap gap-2"><input name="submissionUrl" type="url" required placeholder="https:// link to your project" defaultValue={ownParticipation.submissionUrl ?? ""} className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-900" /><button disabled={busy} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900">Save submission</button></form>}</div>}
          {canManage && participants[event.id] && <div className="mt-5 overflow-x-auto border-t border-zinc-100 pt-4 dark:border-zinc-700"><table className="w-full text-left text-sm"><thead><tr className="text-zinc-500"><th className="py-2">Student</th><th>Level</th><th>Status</th><th>Submission</th><th>Award rank</th></tr></thead><tbody>{participants[event.id].map((person) => <tr key={person.userId} className="border-t border-zinc-100 dark:border-zinc-700"><td className="py-2 font-medium">{person.user.name}</td><td>{person.user.schoolLevel ?? "—"}</td><td>{person.status}</td><td>{person.submissionUrl ? <a className="text-indigo-600 underline" href={person.submissionUrl} target="_blank" rel="noreferrer">Open work</a> : "—"}</td><td><select disabled={event.status === "COMPLETED"} value={ranks[event.id]?.[person.userId] ?? ""} onChange={(e) => setRanks((current) => ({ ...current, [event.id]: { ...current[event.id], [person.userId]: e.target.value } }))} className="rounded border border-zinc-300 bg-white p-1.5 dark:border-zinc-600 dark:bg-zinc-900"><option value="">Participant</option><option value="1">1st</option><option value="2">2nd</option><option value="3">3rd</option></select></td></tr>)}</tbody></table>{event.status === "PUBLISHED" && isFinished && <button disabled={busy} onClick={() => award(event)} className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{participants[event.id].length === 0 ? "Complete event with no participants" : "Issue awards & complete event"}</button>}</div>}
        </article>;
      })}</section>
    </main>
  );
}
