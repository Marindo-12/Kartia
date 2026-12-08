"use client";

import { useState } from "react";

interface SimulateScanButtonProps {
  students: Array<{ id: string; name: string }>;
}

export function SimulateScanButton({ students }: SimulateScanButtonProps) {
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState(students[0]?.id ?? "");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleScan = async (type: string, amount: number, note: string) => {
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/simulate-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, type, amount, note }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to simulate scan");
      }

      setMessage({ type: "success", text: `Added ${amount} points (${type})` });
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
      <h3 className="font-semibold text-zinc-900 dark:text-white mb-4">Simulate NFC Scan</h3>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
        Test point transactions without hardware
      </p>

      {students.length === 0 ? <p className="mb-4 text-sm text-zinc-500">Create a student account to use the local simulator.</p> : <label className="mb-4 block text-sm font-medium">Student account<select value={userId} onChange={(event) => setUserId(event.target.value)} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-700">{students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}</select></label>}

      <div className="space-y-3">
        <button
          onClick={() => handleScan("PRESENCE", 10, "Daily presence")}
          disabled={loading || !userId}
          className="w-full py-2.5 px-4 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
        >
          Presence (+10 pts)
        </button>
        <button
          onClick={() => handleScan("NOTE", 20, "Good grade")}
          disabled={loading || !userId}
          className="w-full py-2.5 px-4 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
        >
          Good Grade (+20 pts)
        </button>
        <button
          onClick={() => handleScan("PROJET", 50, "Project completed")}
          disabled={loading || !userId}
          className="w-full py-2.5 px-4 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
        >
          Project Done (+50 pts)
        </button>
        <button
          onClick={() => handleScan("BUS", -5, "Bus ticket")}
          disabled={loading || !userId}
          className="w-full py-2.5 px-4 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
        >
          Bus Ride (-5 pts)
        </button>
        <button
          onClick={() => handleScan("BUVETTE", -3, "Snack")}
          disabled={loading || !userId}
          className="w-full py-2.5 px-4 bg-pink-600 text-white font-medium rounded-lg hover:bg-pink-700 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
        >
          Snack Bar (-3 pts)
        </button>
      </div>

      {message && (
        <div
          className={`mt-4 p-3 rounded-lg text-sm ${
            message.type === "success"
              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
              : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
          }`}
        >
          {message.text}
        </div>
      )}
    </div>
  );
}
