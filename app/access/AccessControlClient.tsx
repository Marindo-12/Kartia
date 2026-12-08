"use client";

import { FormEvent, useState } from "react";

type AccessPoint = { id: string; name: string; type: string; location: string | null; readerId: string | null; requiredRole: string | null; isActive: boolean; _count: { accessLogs: number } };
type AccessLog = { id: string; cardUid: string; granted: boolean; reason: string | null; createdAt: string | Date; user: { name: string }; accessPoint: { name: string } };
type ScanResult = { granted: boolean; reason: string | null; studentName: string; accessPoint: string; log: { id: string; cardUid: string; granted: boolean; reason: string | null; createdAt: string | Date } };
const accessTypes = ["DOOR", "LIBRARY", "PRINTER", "SPORTS", "DORMITORY", "CAFETERIA", "BUS"];

export function AccessControlClient({ accessPoints: initialPoints, recentLogs: initialLogs, role }: { accessPoints: AccessPoint[]; recentLogs: AccessLog[]; role: string }) {
  const [accessPoints, setAccessPoints] = useState(initialPoints);
  const [recentLogs] = useState(initialLogs);
  const [pointId, setPointId] = useState(initialPoints.find((point) => point.isActive)?.id ?? initialPoints[0]?.id ?? "");
  const [cardUid, setCardUid] = useState("");
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanError, setScanError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const isAdmin = role === "ADMIN";

  async function scan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setScanError(""); setScanResult(null);
    try {
      const response = await fetch("/api/access/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accessPointId: pointId, cardUid }) });
      const data = await response.json();
      if (!response.ok && !data.log) throw new Error(data.error || "Scan failed");
      setScanResult(data);
      setCardUid("");
    } catch (error) { setScanError(error instanceof Error ? error.message : "Scan failed"); }
    finally { setBusy(false); }
  }

  async function createPoint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/admin/access-points", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.get("name"), type: form.get("type"), location: form.get("location"), readerId: form.get("readerId"), requiredRole: form.get("requiredRole") }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create access point");
      const point = { ...data.accessPoint, _count: { accessLogs: 0 } } as AccessPoint;
      setAccessPoints((current) => [...current, point].sort((a, b) => a.name.localeCompare(b.name)));
      setPointId((current) => current || point.id);
      formElement.reset(); setMessage("Access point created.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not create access point"); }
    finally { setBusy(false); }
  }

  async function setActive(point: AccessPoint, isActive: boolean) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/access-points/${point.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update access point");
      setAccessPoints((current) => current.map((item) => item.id === point.id ? { ...item, ...data.accessPoint } : item));
      setMessage(isActive ? "Access point enabled." : "Access point disabled.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update access point"); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Campus services</p><h1 className="mt-1 text-3xl font-bold">Access control</h1><p className="mt-2 text-sm text-zinc-500">Scan a student card to check its access and record the decision.</p></div><a href={isAdmin ? "/admin" : "/dashboard"} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">{isAdmin ? "Admin" : "Dashboard"}</a></div>

    {scanError && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">{scanError}</p>}
    {scanResult && <div role="status" className={`mb-5 rounded-xl border p-4 ${scanResult.granted ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100"}`}><p className="text-lg font-bold">{scanResult.granted ? "Access granted" : "Access denied"}</p><p className="mt-1 text-sm">{scanResult.studentName} · {scanResult.accessPoint}{scanResult.reason ? ` · ${scanResult.reason.replaceAll("_", " ")}` : ""}</p></div>}

    <section className="mb-8 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"><h2 className="text-lg font-semibold">Scan card</h2><p className="mt-1 text-sm text-zinc-500">Use the reader to enter the card UID, then select the matching access point.</p><form onSubmit={scan} className="mt-4 grid gap-3 md:grid-cols-[1fr_2fr_auto]"><select required value={pointId} onChange={(event) => setPointId(event.target.value)} className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 dark:border-zinc-600 dark:bg-zinc-900">{accessPoints.map((point) => <option key={point.id} value={point.id} disabled={!point.isActive}>{point.name}{!point.isActive ? " (disabled)" : ""}</option>)}</select><input required value={cardUid} onChange={(event) => setCardUid(event.target.value)} placeholder="NFC card UID" className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-mono dark:border-zinc-600 dark:bg-zinc-900" /><button disabled={busy || !pointId} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Checking…" : "Check access"}</button></form></section>

    {isAdmin && <section className="mb-8 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"><h2 className="text-lg font-semibold">Manage access points</h2><form onSubmit={createPoint} className="mt-4 grid gap-3 md:grid-cols-2"><input name="name" required maxLength={120} placeholder="Access point name" className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 dark:border-zinc-600 dark:bg-zinc-900" /><select name="type" className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 dark:border-zinc-600 dark:bg-zinc-900">{accessTypes.map((type) => <option key={type}>{type}</option>)}</select><input name="location" maxLength={200} placeholder="Location" className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 dark:border-zinc-600 dark:bg-zinc-900" /><input name="readerId" maxLength={120} placeholder="Reader ID (optional)" className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 dark:border-zinc-600 dark:bg-zinc-900" /><select name="requiredRole" defaultValue="STUDENT" className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 dark:border-zinc-600 dark:bg-zinc-900"><option value="">No role restriction</option>{["STUDENT", "TEACHER", "VENDOR", "PARENT", "ADMIN"].map((accessRole) => <option key={accessRole}>{accessRole}</option>)}</select><button disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50">Add access point</button></form>{message && <p role="status" className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">{message}</p>}<div className="mt-5 divide-y divide-zinc-100 dark:divide-zinc-700">{accessPoints.map((point) => <div key={point.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{point.name} <span className="ml-1 text-xs text-zinc-500">{point.type}</span></p><p className="text-xs text-zinc-500">{point.location || "No location"} · {point._count.accessLogs} scans · minimum role {point.requiredRole || "none"}</p></div><button disabled={busy} onClick={() => setActive(point, !point.isActive)} className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium dark:border-zinc-600">{point.isActive ? "Disable" : "Enable"}</button></div>)}</div></section>}

    {isAdmin && <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"><h2 className="text-lg font-semibold">Recent access log</h2>{recentLogs.length === 0 ? <p className="mt-3 text-sm text-zinc-500">No card scans yet.</p> : <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="text-zinc-500"><th className="py-2">Time</th><th>Student</th><th>Access point</th><th>Decision</th><th>Reason</th></tr></thead><tbody>{recentLogs.map((log) => <tr key={log.id} className="border-t border-zinc-100 dark:border-zinc-700"><td className="py-2">{new Date(log.createdAt).toLocaleString()}</td><td>{log.user.name}</td><td>{log.accessPoint.name}</td><td className={log.granted ? "text-emerald-700" : "text-red-700"}>{log.granted ? "Granted" : "Denied"}</td><td>{log.reason?.replaceAll("_", " ") || "—"}</td></tr>)}</tbody></table></div>}</section>}
  </main>;
}
