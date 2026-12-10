"use client";

import { useState, useEffect } from "react";
import { Transaction } from "@prisma/client";

type TransactionRow = Transaction & { contestation: { id: string; status: string; reason: string; reviewNote: string | null } | null };

interface TransactionTableProps {
  transactions: TransactionRow[];
  canContest: boolean;
}

const typeColors: Record<string, string> = {
  PRESENCE: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  NOTE: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  PROJET: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  BUS: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  BUVETTE: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
  STORE: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  PURCHASE: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  REFUND: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
  CERTIFICATE: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
};

export function TransactionTable({ transactions, canContest }: TransactionTableProps) {
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [now, setNow] = useState<number>(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  async function contest(transaction: TransactionRow) {
    const reason = window.prompt("Explain why this point transaction is incorrect (5 to 1,000 characters):")?.trim();
    if (!reason) return;
    setSubmitting(transaction.id);
    try {
      const response = await fetch("/api/student/contestations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: transaction.id, reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not submit contestation");
      window.location.reload();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Could not submit contestation");
      setSubmitting(null);
    }
  }
  if (transactions.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-8 text-center">
        <p className="text-zinc-500 dark:text-zinc-400">No transactions yet</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-700/50 border-b border-zinc-200 dark:border-zinc-700">
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Date
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Type
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Description
              </th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Amount
              </th>
              {canContest && <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Contestation</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {transactions.map((tx) => (
              <tr key={tx.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                <td className="px-4 py-3 text-sm text-zinc-900 dark:text-white">
                  {new Date(tx.createdAt).toLocaleDateString("fr-FR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3 text-sm">
                  <span
                    className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                      typeColors[tx.type] || "bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    {tx.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                  {tx.note || "—"}
                </td>
                <td className="px-4 py-3 text-sm font-medium text-right">
                  <span className={tx.amount >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
                    {tx.amount >= 0 ? "+" : ""}{tx.amount.toLocaleString()}
                  </span>
                </td>
                {canContest && <td className="px-4 py-3 text-sm">{tx.contestation ? <div><span className="font-medium">{tx.contestation.status}</span>{tx.contestation.reviewNote && <p className="mt-1 max-w-56 text-xs text-zinc-500">{tx.contestation.reviewNote}</p>}</div> : !tx.isContested && tx.source !== "STORE_PURCHASE" && tx.type !== "STORE_PURCHASE" && now >= new Date(tx.createdAt).getTime() && now - new Date(tx.createdAt).getTime() <= 48 * 60 * 60 * 1000 ? <button type="button" disabled={submitting === tx.id} onClick={() => contest(tx)} className="text-xs font-medium text-blue-700 underline disabled:opacity-50 dark:text-blue-300">{submitting === tx.id ? "Submitting…" : "Contest within 48h"}</button> : <span className="text-xs text-zinc-400">—</span>}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
