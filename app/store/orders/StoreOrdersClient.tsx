"use client";

import { useState } from "react";
import Link from "next/link";
import { Order } from "@prisma/client";

interface ProductSeller {
  id: string;
  name: string | null;
  email: string | null;
}

interface OrderWithRelations extends Order {
  product: {
    id: string;
    name: string;
    price: number;
    images: string[];
    category: string | null;
    seller?: ProductSeller;
    sellerId?: string;
    description?: string | null;
  } | null;
  user?: {
    id: string;
    name: string | null;
    email: string | null;
  };
}

interface StoreOrdersClientProps {
  purchases: OrderWithRelations[];
  sales: OrderWithRelations[];
}

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  DELIVERED: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  CONFIRMED: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  DISPUTED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const statusLabels: Record<string, string> = {
  PENDING: "Pending",
  DELIVERED: "Delivered",
  CONFIRMED: "Confirmed",
  DISPUTED: "Disputed",
};

export function StoreOrdersClient({ purchases, sales }: StoreOrdersClientProps) {
  const [activeTab, setActiveTab] = useState<"purchases" | "sales">("purchases");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  const handleAction = async (orderId: string, action: string, data?: Record<string, unknown>) => {
    setLoading(orderId);
    setMessage(null);

    try {
      const res = await fetch(`/api/store/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...data }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Action failed");
      }

      setMessage({ type: "success", text: "Action completed successfully" });
      window.location.reload();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setLoading(null);
    }
  };

  const handleMarkDelivered = (order: OrderWithRelations) => {
    handleAction(order.id, "mark_delivered", { deliveryMethod: "IN_PERSON" });
  };

  const handleConfirmDelivery = async (order: OrderWithRelations) => {
    const confirmed = window.confirm(
      `Confirm you received "${order.product?.name}"? This completes the transaction.`
    );
    if (confirmed) {
      const nfc = order.deliveryMethod === "NFC_HANDOFF";
      await handleAction(order.id, "confirm_delivery", {
        deliveryMethod: nfc ? "NFC_HANDOFF" : "IN_PERSON",
        ...(nfc && order.nfcHandshakeId ? { nfcHandshakeId: order.nfcHandshakeId } : {}),
      });
    }
  };

  const handleOpenDispute = (order: OrderWithRelations) => {
    const reason = window.prompt("Enter dispute reason:");
    if (reason) {
      handleAction(order.id, "open_dispute", { reason });
    }
  };

  const handleInitiateNFC = async (order: OrderWithRelations) => {
    setLoading(order.id);
    try {
      const res = await fetch("/api/nfc/handshake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "initiate", orderId: order.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to initiate NFC");

      window.alert("NFC handoff requested. Ask the seller to refresh their orders and scan both cards within five minutes.");
      window.location.reload();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setLoading(null);
    }
  };

  const handleCompleteNFC = async (order: OrderWithRelations) => {
    const buyerCardUid = window.prompt("Scan or enter the buyer's card UID:");
    if (!buyerCardUid) return;
    const sellerCardUid = window.prompt("Scan or enter your seller card UID:");
    if (!sellerCardUid) return;
    setLoading(order.id);
    try {
      const res = await fetch("/api/nfc/handshake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete", orderId: order.id, buyerCardUid, sellerCardUid }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to complete NFC handoff");
      setMessage({ type: "success", text: "NFC handoff verified. The buyer can now confirm receipt." });
      window.location.reload();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setLoading(null);
    }
  };

  const handleReceipt = async (order: OrderWithRelations) => {
    try {
      const res = await fetch(`/api/store/orders/${order.id}/receipt`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not issue receipt");
      const receipt = data.receipt;
      const verifyUrl = `${window.location.origin}/api/store/receipts/${order.id}/verify?signature=${receipt.signature}`;
      const printWindow = window.open("", "_blank", "noopener,noreferrer,width=900,height=700");
      if (!printWindow) throw new Error("Autorisez les fenêtres popup pour télécharger le certificat.");
      const safe = (value: unknown) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
      printWindow.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Certificat de paiement ${safe(receipt.orderId)}</title><style>body{margin:0;background:#edf2f5;font:16px Arial;color:#13252b}.sheet{box-sizing:border-box;width:900px;min-height:620px;margin:35px auto;padding:55px;border:12px solid #0f766e;background:#fff;position:relative}.sheet:after{content:'';position:absolute;inset:12px;border:1px solid #d5e6e3;pointer-events:none}.brand{color:#0f766e;font-weight:bold;letter-spacing:3px}.eyebrow{margin-top:65px;color:#64748b;text-transform:uppercase;letter-spacing:2px;font-size:13px}h1{font-family:Georgia,serif;font-size:42px;margin:12px 0;color:#12343a}.copy{color:#475569;line-height:1.7}.grid{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:38px}.item{border-bottom:1px solid #dbe4e7;padding:12px 0}.label{font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b}.value{margin-top:7px;font-weight:600}.total{font-size:24px;color:#0f766e}.foot{margin-top:38px;padding-top:18px;border-top:1px solid #dbe4e7;font-size:11px;color:#64748b;word-break:break-all}.seal{float:right;border:2px solid #0f766e;color:#0f766e;border-radius:50%;width:82px;height:82px;display:grid;place-items:center;text-align:center;font-size:10px;font-weight:bold}@media print{body{background:#fff}.sheet{margin:0;width:100%;min-height:100vh;break-after:avoid}}</style><main class="sheet"><div class="brand">KARTATI · CAMPUS</div><div class="seal">PAIEMENT<br>VÉRIFIABLE</div><p class="eyebrow">Justificatif numérique</p><h1>Certificat de paiement</h1><p class="copy">Nous certifions que le paiement suivant a été enregistré dans le registre sécurisé Kartati.</p><div class="grid"><div class="item"><div class="label">Produit</div><div class="value">${safe(order.product?.name)}</div></div><div class="item"><div class="label">Quantité</div><div class="value">${safe(receipt.quantity)}</div></div><div class="item"><div class="label">Date du paiement</div><div class="value">${safe(new Date(receipt.purchasedAt).toLocaleString("fr-FR"))}</div></div><div class="item"><div class="label">Montant payé</div><div class="value total">${safe(receipt.total)} points</div></div></div><div class="foot">Référence unique : ${safe(receipt.orderId)}<br>Signature cryptographique : ${safe(receipt.signature)}<br>Vérifier l’authenticité : ${safe(verifyUrl)}</div></main><script>window.onload=()=>window.print()</script></html>`);
      printWindow.document.close();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Could not issue receipt" });
    }
  };

  const renderOrderCard = (order: OrderWithRelations, isPurchase: boolean) => {
    const status = order.deliveryStatus;
    const product = order.product;
    const otherParty = isPurchase ? product?.seller : order.user;

    const canMarkDelivered = !isPurchase && status === "PENDING";
    const canConfirmDelivery = isPurchase && status === "DELIVERED";
    const canDispute = (isPurchase || !isPurchase) && status !== "CONFIRMED" && status !== "DISPUTED";
    const canNFC = isPurchase && !order.nfcHandshakeId && (status === "PENDING" || status === "DELIVERED");

    return (
      <div key={order.id} className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
        <div className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="relative w-16 h-16 bg-zinc-100 dark:bg-zinc-700 rounded-lg flex items-center justify-center flex-shrink-0">
                {product?.images && product.images.length > 0 ? (
                  <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <svg className="w-8 h-8 text-zinc-300 dark:text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-zinc-900 dark:text-white truncate">{product?.name}</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 truncate">{product?.description || "No description"}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`px-2 py-0.5 text-xs rounded-full ${statusColors[status] || statusColors.PENDING}`}>
                    {statusLabels[status] || status}
                  </span>
                  <span className="text-xs text-zinc-400 dark:text-zinc-500">
                    {isPurchase ? "from" : "to"} {otherParty?.name || "Unknown"}
                  </span>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-lg font-bold text-green-600 dark:text-green-400">{order.total} pts</p>
                <p className="text-xs text-zinc-500">{order.quantity} x {product?.price} pts</p>
                <p className="text-[11px] text-zinc-400">Ref. {order.id}</p>
                <p className="text-xs text-zinc-400 dark:text-zinc-500">{new Date(order.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 pt-4 border-t border-zinc-100 dark:border-zinc-700">
            {isPurchase && (
              <button onClick={() => handleReceipt(order)} className="px-3 py-1.5 rounded-lg border border-teal-200 text-sm text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:text-teal-300 dark:hover:bg-teal-950/40">
                Payment receipt
              </button>
            )}
            {canMarkDelivered && (
              <button
                onClick={() => handleMarkDelivered(order)}
                disabled={loading === order.id}
                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Mark Delivered
              </button>
            )}
            {!isPurchase && (status === "PENDING" || status === "DELIVERED") && order.nfcHandshakeId && (
              <button
                onClick={() => handleCompleteNFC(order)}
                disabled={loading === order.id}
                className="px-3 py-1.5 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                Complete NFC Handoff
              </button>
            )}
            {canConfirmDelivery && (
              <button
                onClick={() => handleConfirmDelivery(order)}
                disabled={loading === order.id}
                className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                Confirm Delivery
              </button>
            )}
            {canNFC && (
              <button
                onClick={() => handleInitiateNFC(order)}
                disabled={loading === order.id}
                className="px-3 py-1.5 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                NFC Handoff
              </button>
            )}
            {canDispute && (
              <button
                onClick={() => handleOpenDispute(order)}
                disabled={loading === order.id}
                className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                Open Dispute
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const orders = activeTab === "purchases" ? purchases : sales;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">My Orders</h1>
          <nav className="flex items-center gap-3">
            <Link href="/store" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Browse Store
            </Link>
            <Link href="/store/sell" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Sell
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="mb-6 flex gap-4">
          <button
            onClick={() => setActiveTab("purchases")}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "purchases"
                ? "bg-blue-600 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
            }`}
          >
            Purchases ({purchases.length})
          </button>
          <button
            onClick={() => setActiveTab("sales")}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "sales"
                ? "bg-blue-600 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
            }`}
          >
            Sales ({sales.length})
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

        {orders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-zinc-500 dark:text-zinc-400 text-lg">
              {activeTab === "purchases" ? "No purchases yet" : "No sales yet"}
            </p>
            <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-2">
              {activeTab === "purchases" ? "Start shopping at the store!" : "List items to start selling!"}
            </p>
            <Link
              href="/store"
              className="inline-block mt-4 text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              {activeTab === "purchases" ? "Browse Store" : "Create Listing"}
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => renderOrderCard(order, activeTab === "purchases"))}
          </div>
        )}
      </main>
    </div>
  );
}
