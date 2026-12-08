"use client";

import { useState } from "react";

interface VendorPaymentProps {
  merchants: Array<{ id: string; name: string; commissionRate: number }>;
}

const paymentTypes = [
  { type: "BUS", label: "Bus Ticket", amount: -5, icon: "🚌", color: "bg-orange-600" },
  { type: "BUVETTE", label: "Snack Bar", amount: -3, icon: "🍫", color: "bg-pink-600" },
  { type: "STORE", label: "Store Purchase", amount: -10, icon: "🛍️", color: "bg-green-600" },
];

export function VendorPayment({ merchants }: VendorPaymentProps) {
  const [selectedType, setSelectedType] = useState<typeof paymentTypes[0]>(paymentTypes[0]);
  const [merchantId, setMerchantId] = useState(merchants[0]?.id ?? "");
  const [cardUid, setCardUid] = useState("");
  const [customAmount, setCustomAmount] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [processing, setProcessing] = useState(false);

  const handlePayment = async () => {
    if (!merchantId) {
      setMessage({ type: "error", text: "This account has no active merchant partner" });
      return;
    }
    if (!cardUid.trim()) {
      setMessage({ type: "error", text: "Please enter a card UID" });
      return;
    }

    const amount = customAmount ? parseInt(customAmount) : selectedType.amount;
    if (isNaN(amount) || amount >= 0) {
      setMessage({ type: "error", text: "Invalid amount" });
      return;
    }

    setProcessing(true);
    setMessage(null);

    try {
      const res = await fetch("/api/vendor/charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardUid: cardUid.trim(),
          amount,
          type: selectedType.type,
          note: `${selectedType.label} payment`,
          merchantId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Payment failed");
      }

      setMessage({ type: "success", text: `Charged ${Math.abs(amount)} pts at ${data.merchant}. Commission: ${data.commission} pts.` });
      setCardUid("");
      setCustomAmount("");
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">Payment Terminal</h2>
        <p className="text-zinc-500 dark:text-zinc-400">Scan NFC card and select payment type</p>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6 mb-6">
        {merchants.length === 0 ? <p className="mb-6 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">No active merchant is assigned to this account. Ask an administrator to link your vendor account to a merchant partner.</p> : <div className="mb-6"><label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Merchant partner</label><select value={merchantId} onChange={(event) => setMerchantId(event.target.value)} className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 dark:border-zinc-600 dark:bg-zinc-700">{merchants.map((merchant) => <option key={merchant.id} value={merchant.id}>{merchant.name} · {Math.round(merchant.commissionRate * 100)}% commission</option>)}</select></div>}
        <div className="mb-6">
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Card UID</label>
          <input
            type="text"
            value={cardUid}
            onChange={(e) => setCardUid(e.target.value)}
            placeholder="Scan NFC card (e.g., 04A2B3C4D5E6F7)"
            className="w-full px-4 py-3 text-lg font-mono border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoFocus
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Payment Type</label>
          <div className="grid grid-cols-3 gap-3">
            {paymentTypes.map((pt) => (
              <button
                key={pt.type}
                type="button"
                onClick={() => setSelectedType(pt)}
                className={`p-4 rounded-xl border-2 text-center transition-all ${
                  selectedType.type === pt.type
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                    : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                }`}
              >
                <span className="text-3xl block mb-2">{pt.icon}</span>
                <span className="font-medium text-zinc-900 dark:text-white">{pt.label}</span>
                <span className="text-sm text-zinc-500 dark:text-zinc-400 block mt-1">
                  {pt.amount < 0 ? Math.abs(pt.amount) : pt.amount} pts
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Custom Amount (optional)</label>
          <input
            type="number"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            placeholder="Custom amount in points (negative for charge)"
            className="w-full px-4 py-3 text-lg border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          onClick={handlePayment}
          disabled={processing || !cardUid.trim() || !merchantId}
          className="w-full py-4 px-6 bg-blue-600 text-white text-lg font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {processing ? "Processing..." : `Charge ${Math.abs(customAmount ? parseInt(customAmount) : selectedType.amount)} pts`}
        </button>
      </div>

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

      <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
        <h3 className="font-semibold text-zinc-900 dark:text-white mb-4">Quick Amount Buttons</h3>
        <div className="grid grid-cols-4 gap-2">
          {[-1, -2, -3, -5, -10, -15, -20, -50].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setCustomAmount(String(amt))}
              className="py-3 px-4 bg-zinc-100 dark:bg-zinc-700 text-zinc-900 dark:text-white rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-600 font-medium transition-colors"
            >
              {amt} pts
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
