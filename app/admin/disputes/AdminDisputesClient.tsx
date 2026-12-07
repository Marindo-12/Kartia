"use client";

import { useState } from "react";
import { Dispute } from "@prisma/client";

interface DisputeWithRelations extends Dispute {
  order: {
    id: string;
    userId: string;
    productId: string;
    total: number;
    deliveryStatus: string;
    user: { id: string; name: string; email: string };
    product: { id: string; name: string; price: number; sellerId: string; seller: { id: string; name: string; email: string } };
  };
  openedBy: { id: string; name: string; email: string };
}

interface AdminDisputesClientProps {
  disputes: DisputeWithRelations[];
}

export function AdminDisputesClient({ disputes }: AdminDisputesClientProps) {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [resolving, setResolving] = useState<string | null>(null);

  const handleResolve = async (disputeId: string, action: "resolve_buyer" | "resolve_seller" | "close") => {
    setLoading(disputeId);
    setMessage(null);

    try {
      const res = await fetch(`/api/store/disputes/${disputeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, resolution: action }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to resolve dispute");
      }

      setMessage({ type: "success", text: `Dispute resolved: ${action}` });
      window.location.reload();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setLoading(null);
    }
  };

  if (disputes.length === 0) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-500 dark:text-zinc-400 text-lg">No open disputes</p>
          <a href="/admin" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 ml-2">Back to Admin</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Dispute Management</h1>
          <a href="/admin" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
            ← Back to Admin
          </a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {message && (
          <div
            className={`mb-6 p-4 rounded-xl ${
              message.type === "success"
                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="space-y-4">
          {disputes.map((dispute) => (
            <div key={dispute.id} className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-4 mb-4">
                    <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">
                      {dispute.order.product.name}
                    </h3>
                    <span className="px-2 py-1 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-sm rounded-full">
                      OPEN
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-sm">
                    <div>
                      <p className="text-zinc-500 dark:text-zinc-400">Buyer</p>
                      <p className="font-medium text-zinc-900 dark:text-white">{dispute.order.user.name}</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 dark:text-zinc-400">Seller</p>
                      <p className="font-medium text-zinc-900 dark:text-white">{dispute.order.product.seller.name}</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 dark:text-zinc-400">Opened by</p>
                      <p className="font-medium text-zinc-900 dark:text-white">{dispute.openedBy.name}</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 dark:text-zinc-400">Amount</p>
                      <p className="font-medium text-green-600 dark:text-green-400">{dispute.order.total} pts</p>
                    </div>
                  </div>
                  <div className="mt-4 p-4 bg-zinc-50 dark:bg-zinc-700/50 rounded-lg">
                    <p className="text-zinc-500 dark:text-zinc-400 text-sm">Reason:</p>
                    <p className="text-zinc-900 dark:text-white mt-1">{dispute.reason}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleResolve(dispute.id, "resolve_buyer")}
                    disabled={loading === dispute.id}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    {loading === dispute.id ? "Resolving..." : "Rule for Buyer"}
                  </button>
                  <button
                    onClick={() => handleResolve(dispute.id, "resolve_seller")}
                    disabled={loading === dispute.id}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading === dispute.id ? "Resolving..." : "Rule for Seller"}
                  </button>
                  <button
                    onClick={() => handleResolve(dispute.id, "close")}
                    disabled={loading === dispute.id}
                    className="px-4 py-2 bg-zinc-600 text-white rounded-lg hover:bg-zinc-700 disabled:opacity-50"
                  >
                    {loading === dispute.id ? "Closing..." : "Close Dispute"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}