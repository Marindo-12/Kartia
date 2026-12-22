"use client";

import { FormEvent, useState } from "react";

type JobOffer = {
  id: string; companyId: string; title: string; description: string; type: string;
  location: string | null; remote: boolean; salaryMin: number | null; salaryMax: number | null;
  requirements: string | null; applicationDeadline: Date | string | null; isActive: boolean;
  company: { id: string; name: string; website: string | null; contactEmail: string | null; logoUrl: string | null };
};
type Company = { id: string; name: string };
type JobApplication = { id: string; applicantName: string; applicantEmail: string; coverLetter: string | null; status: string; createdAt: string };
const types = ["INTERNSHIP", "FULL_TIME", "PART_TIME", "APPRENTICESHIP"];
const labels: Record<string, string> = { INTERNSHIP: "Internship", FULL_TIME: "Full time", PART_TIME: "Part time", APPRENTICESHIP: "Apprenticeship" };
const deadlineInputValue = (value: Date | string | null) => value ? new Date(value).toISOString().slice(0, 10) : "";
const deadlineHasPassed = (value: Date | string | null) => Boolean(value && new Date(value).getTime() < Date.now());

export function JobsClient({ initialOffers, companies, role }: { initialOffers: JobOffer[]; companies: Company[]; role: string }) {
  const [offers, setOffers] = useState(initialOffers);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [applicationOfferId, setApplicationOfferId] = useState<string | null>(null);
  const [applicationStatuses, setApplicationStatuses] = useState<Record<string, string>>({});
  const [applicationBusy, setApplicationBusy] = useState<string | null>(null);
  const [applicationsOfferId, setApplicationsOfferId] = useState<string | null>(null);
  const [applicationsByOffer, setApplicationsByOffer] = useState<Record<string, JobApplication[]>>({});
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const canManage = role === "COMPANY" || role === "ADMIN";

  async function request(url: string, method: string, body?: unknown) {
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  async function createOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const optionalSalary = (name: string) => form.get(name) ? Number(form.get(name)) : null;
    try {
      const data = await request("/api/company/jobs", "POST", {
        companyId: form.get("companyId"), title: form.get("title"), description: form.get("description"),
        type: form.get("type"), location: form.get("location"), remote: form.get("remote") === "on",
        salaryMin: optionalSalary("salaryMin"), salaryMax: optionalSalary("salaryMax"), requirements: form.get("requirements"), applicationDeadline: form.get("applicationDeadline"),
      });
      const company = companies.find((item) => item.id === data.offer.companyId);
      if (company) setOffers((current) => [{ ...data.offer, company: { ...company, website: null, contactEmail: null, logoUrl: null } }, ...current]);
      formElement.reset();
      setMessage("Job offer published.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not create job offer"); }
    finally { setBusy(false); }
  }

  async function setActive(offer: JobOffer, isActive: boolean) {
    setBusy(true); setMessage("");
    try {
      const data = await request(`/api/company/jobs/${offer.id}`, "PATCH", { isActive });
      setOffers((current) => current.map((item) => item.id === offer.id ? { ...item, ...data.offer } : item));
      setMessage(isActive ? "Job offer reactivated." : "Job offer closed.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update job offer"); }
    finally { setBusy(false); }
  }

  async function saveOffer(event: FormEvent<HTMLFormElement>, offer: JobOffer) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = new FormData(event.currentTarget);
    const optionalSalary = (name: string) => form.get(name) ? Number(form.get(name)) : null;
    try {
      const data = await request(`/api/company/jobs/${offer.id}`, "PATCH", {
        title: form.get("title"), description: form.get("description"), type: form.get("type"),
        location: form.get("location"), remote: form.get("remote") === "on",
        salaryMin: optionalSalary("salaryMin"), salaryMax: optionalSalary("salaryMax"), requirements: form.get("requirements"), applicationDeadline: form.get("applicationDeadline"),
      });
      setOffers((current) => current.map((item) => item.id === offer.id ? { ...item, ...data.offer } : item));
      setEditingOfferId(null);
      setMessage("Job listing updated.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update job listing"); }
    finally { setBusy(false); }
  }

  async function submitApplication(event: FormEvent<HTMLFormElement>, offer: JobOffer) {
    event.preventDefault(); setApplicationBusy(offer.id); setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const data = await request(`/api/company/jobs/${offer.id}/applications`, "POST", { coverLetter: form.get("coverLetter") });
      setApplicationStatuses((current) => ({ ...current, [offer.id]: data.application.status }));
      setApplicationOfferId(null);
      setMessage("Application submitted. Your name and account email were shared with the hiring company.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit your application");
    } finally { setApplicationBusy(null); }
  }

  async function beginApplication(offer: JobOffer) {
    setApplicationBusy(offer.id); setMessage("");
    try {
      const data = await request(`/api/company/jobs/${offer.id}/applications`, "GET");
      if (data.application) setApplicationStatuses((current) => ({ ...current, [offer.id]: data.application.status }));
      else setApplicationOfferId(offer.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not check application status");
    } finally { setApplicationBusy(null); }
  }

  async function toggleApplications(offer: JobOffer) {
    if (applicationsOfferId === offer.id) { setApplicationsOfferId(null); return; }
    setApplicationBusy(offer.id); setMessage("");
    try {
      const data = await request(`/api/company/jobs/${offer.id}/applications`, "GET");
      setApplicationsByOffer((current) => ({ ...current, [offer.id]: data.applications }));
      setApplicationsOfferId(offer.id);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not load applicants"); }
    finally { setApplicationBusy(null); }
  }

  async function updateApplication(offer: JobOffer, application: JobApplication, status: string) {
    setApplicationBusy(application.id); setMessage("");
    try {
      const data = await request(`/api/company/jobs/${offer.id}/applications`, "PATCH", { applicationId: application.id, status });
      setApplicationsByOffer((current) => ({
        ...current,
        [offer.id]: (current[offer.id] ?? []).map((item) => item.id === application.id ? { ...item, status: data.application.status } : item),
      }));
      setMessage(`Application marked ${status.toLowerCase()}.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update application"); }
    finally { setApplicationBusy(null); }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Kartati careers</p><h1 className="mt-1 text-3xl font-bold text-zinc-900 dark:text-white">Internships & jobs</h1><p className="mt-2 text-zinc-500 dark:text-zinc-400">Opportunities shared by Kartati company partners.</p></div>
        <div className="flex gap-3">{role === "COMPANY" && <a href="/company/talent" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Talent pool</a>}<a href="/events" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Challenges</a><a href="/dashboard" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Dashboard</a></div>
      </div>

      {message && <p role="status" className="mb-5 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">{message}</p>}

      {canManage && companies.length > 0 && <section className="mb-8 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800">
        <h2 className="text-lg font-semibold">Post a job</h2><p className="mb-5 mt-1 text-sm text-zinc-500">Published listings are visible to signed-in students.</p>
        <form onSubmit={createOffer} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm">Company<select name="companyId" required className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900">{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></label>
          <label className="text-sm">Title<input name="title" required maxLength={140} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <label className="text-sm">Type<select name="type" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900">{types.map((type) => <option key={type} value={type}>{labels[type]}</option>)}</select></label>
          <label className="text-sm">Location<input name="location" maxLength={200} placeholder="Casablanca or remote" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <label className="text-sm">Application deadline (optional)<input name="applicationDeadline" type="date" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <label className="flex items-center gap-2 text-sm"><input name="remote" type="checkbox" /> Remote eligible</label>
          <div className="grid grid-cols-2 gap-3"><label className="text-sm">Minimum salary (MAD)<input name="salaryMin" type="number" min="0" step="1" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label><label className="text-sm">Maximum salary (MAD)<input name="salaryMax" type="number" min="0" step="1" className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label></div>
          <label className="text-sm md:col-span-2">Description<textarea name="description" required maxLength={5000} rows={3} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <label className="text-sm md:col-span-2">Requirements<textarea name="requirements" maxLength={4000} rows={2} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
          <div className="md:col-span-2"><button disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">Publish listing</button></div>
        </form>
      </section>}

      <section className="space-y-4">{offers.length === 0 ? <div className="rounded-2xl border border-dashed border-zinc-300 py-16 text-center text-zinc-500 dark:border-zinc-700">No active job listings right now.</div> : offers.map((offer) => <article key={offer.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800">
        <div className="flex flex-wrap items-start justify-between gap-4"><div className="max-w-3xl"><div className="flex flex-wrap gap-2"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">{labels[offer.type] ?? offer.type}</span>{!offer.isActive && <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600 dark:bg-zinc-700">Closed</span>}</div><h2 className="mt-2 text-xl font-bold">{offer.title}</h2><p className="mt-1 text-sm text-zinc-500">{offer.company.name} · {offer.remote ? "Remote eligible" : offer.location || "Location not specified"}</p><p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">{offer.description}</p>{offer.requirements && <p className="mt-3 text-sm"><span className="font-semibold">Requirements: </span>{offer.requirements}</p>}<p className="mt-3 text-sm text-zinc-500">{offer.salaryMin !== null || offer.salaryMax !== null ? `${offer.salaryMin?.toLocaleString() ?? "—"} – ${offer.salaryMax?.toLocaleString() ?? "—"} MAD` : "Salary not listed"}</p>{offer.applicationDeadline && <p className={`mt-2 text-sm ${deadlineHasPassed(offer.applicationDeadline) ? "text-rose-700 dark:text-rose-300" : "text-zinc-500"}`}>Application deadline: {new Date(offer.applicationDeadline).toLocaleDateString()}{deadlineHasPassed(offer.applicationDeadline) ? " · Deadline passed" : ""}</p>}</div>
        </div>
        {canManage && <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-700">
          <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setEditingOfferId(editingOfferId === offer.id ? null : offer.id)} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">{editingOfferId === offer.id ? "Cancel edit" : "Edit listing"}</button><button type="button" disabled={busy} onClick={() => setActive(offer, !offer.isActive)} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm disabled:opacity-50 dark:border-zinc-600">{offer.isActive ? "Close listing" : "Reopen listing"}</button><button type="button" disabled={applicationBusy === offer.id} onClick={() => toggleApplications(offer)} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-zinc-600">{applicationBusy === offer.id ? "Loading…" : applicationsOfferId === offer.id ? "Hide applicants" : "View applicants"}</button></div>
          {editingOfferId === offer.id && <form onSubmit={(event) => saveOffer(event, offer)} className="mt-4 grid gap-4 rounded-xl bg-zinc-50 p-4 md:grid-cols-2 dark:bg-zinc-900">
            <label className="text-sm">Title<input name="title" required maxLength={140} defaultValue={offer.title} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-800" /></label>
            <label className="text-sm">Type<select name="type" defaultValue={offer.type} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-800">{types.map((type) => <option key={type} value={type}>{labels[type]}</option>)}</select></label>
            <label className="text-sm">Location<input name="location" maxLength={200} defaultValue={offer.location ?? ""} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-800" /></label>
            <label className="text-sm">Application deadline<input name="applicationDeadline" type="date" defaultValue={deadlineInputValue(offer.applicationDeadline)} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-800" /></label>
            <label className="flex items-center gap-2 text-sm"><input name="remote" type="checkbox" defaultChecked={offer.remote} /> Remote eligible</label>
            <div className="grid grid-cols-2 gap-3"><label className="text-sm">Minimum salary (MAD)<input name="salaryMin" type="number" min="0" step="1" defaultValue={offer.salaryMin ?? ""} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-800" /></label><label className="text-sm">Maximum salary (MAD)<input name="salaryMax" type="number" min="0" step="1" defaultValue={offer.salaryMax ?? ""} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-800" /></label></div>
            <label className="text-sm md:col-span-2">Description<textarea name="description" required maxLength={5000} rows={3} defaultValue={offer.description} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-800" /></label>
            <label className="text-sm md:col-span-2">Requirements<textarea name="requirements" maxLength={4000} rows={2} defaultValue={offer.requirements ?? ""} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-800" /></label>
            <div className="md:col-span-2"><button disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save changes"}</button></div>
          </form>}
          {applicationsOfferId === offer.id && <div className="mt-4 space-y-3">{(applicationsByOffer[offer.id] ?? []).length === 0 ? <p className="text-sm text-zinc-500">No applications yet.</p> : (applicationsByOffer[offer.id] ?? []).map((application) => <article key={application.id} className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{application.applicantName}</h3><a className="text-sm text-indigo-700 underline dark:text-indigo-300" href={`mailto:${application.applicantEmail}`}>{application.applicantEmail}</a><p className="mt-1 text-xs text-zinc-500">Applied {new Date(application.createdAt).toLocaleDateString()}</p></div><span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">{application.status}</span></div>{application.coverLetter && <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">{application.coverLetter}</p>}<div className="mt-3 flex flex-wrap gap-2">{["REVIEWING", "ACCEPTED", "REJECTED"].map((status) => <button key={status} disabled={application.status === status || applicationBusy === application.id} onClick={() => updateApplication(offer, application, status)} className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs disabled:opacity-40 dark:border-zinc-600">{status === "REVIEWING" ? "Mark reviewing" : status === "ACCEPTED" ? "Accept" : "Reject"}</button>)}</div></article>)}</div>}
        </div>}
        {role === "STUDENT" && offer.isActive && <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-700">
          {deadlineHasPassed(offer.applicationDeadline) ? <p className="text-sm text-rose-700 dark:text-rose-300">The application deadline has passed.</p> : <>
          {applicationStatuses[offer.id] ? <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Application submitted · {applicationStatuses[offer.id].toLowerCase()}</p> : applicationOfferId === offer.id ? <form onSubmit={(event) => submitApplication(event, offer)} className="space-y-3">
            <p className="text-xs text-zinc-500">Submitting shares your account name and email with {offer.company.name}.</p>
            <label className="block text-sm">Cover letter (optional)<textarea name="coverLetter" maxLength={3000} rows={4} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 dark:border-zinc-600 dark:bg-zinc-900" /></label>
            <div className="flex gap-2"><button disabled={applicationBusy === offer.id} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{applicationBusy === offer.id ? "Submitting…" : "Submit application"}</button><button type="button" onClick={() => setApplicationOfferId(null)} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Cancel</button></div>
          </form> : <button disabled={applicationBusy === offer.id} onClick={() => beginApplication(offer)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{applicationBusy === offer.id ? "Checking…" : "Apply"}</button>}
          </>}
        </div>}
      </article>)}</section>
    </main>
  );
}
