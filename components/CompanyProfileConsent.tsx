"use client";

import { useState } from "react";

export function CompanyProfileConsent({
  initialConsent, parentApproved, needsParentApproval, parentLinked,
}: {
  initialConsent: boolean;
  parentApproved: boolean;
  needsParentApproval: boolean;
  parentLinked: boolean;
}) {
  const [enabled, setEnabled] = useState(initialConsent);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function toggle() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/student/company-profile-consent", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !enabled }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update your sharing preference");
      setEnabled(result.consent.companyProfileConsent);
      setMessage(result.consent.companyProfileConsent ? "Your profile is opted in." : "Your profile is no longer shared.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update your preference"); }
    finally { setBusy(false); }
  }

  const waitingForParent = needsParentApproval && (!parentLinked || !parentApproved);
  return (
    <section className="mb-6 rounded-xl border border-indigo-200 bg-white p-5 dark:border-indigo-900 dark:bg-zinc-800">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl"><h3 className="font-semibold text-zinc-900 dark:text-white">Company profile sharing</h3><p className="mt-1 text-sm text-zinc-500">Opt in to let active Kartati company partners view your name, school level, merit level and score, plus verified certificate titles. You can opt out at any time.</p>
          {needsParentApproval && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">Because your age is under 18 or not recorded, a linked parent must also approve this sharing. {!parentLinked ? "Ask the school to link your parent account." : parentApproved ? "Your parent has approved." : "Waiting for parent approval in the parent dashboard."}</p>}
          {message && <p role="status" className="mt-2 text-sm text-indigo-700 dark:text-indigo-300">{message}</p>}
        </div>
        <button type="button" onClick={toggle} disabled={busy} aria-pressed={enabled} className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${enabled ? "border border-zinc-300 text-zinc-700 dark:border-zinc-600 dark:text-zinc-200" : "bg-indigo-600 text-white"}`}>
          {busy ? "Saving…" : enabled ? "Opt out" : "Opt in"}
        </button>
      </div>
      {enabled && waitingForParent && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">Your profile remains hidden from companies until the parent approval is recorded.</p>}
    </section>
  );
}
