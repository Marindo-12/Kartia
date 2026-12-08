"use client";

import { useEffect, useState } from "react";

type Vendor = { id: string; name: string | null; email: string | null };
type Merchant = { id: string; name: string; category: string; ownerId: string | null; isActive: boolean; commissionRate: number; owner: Vendor | null; _count: { transactions: number } };

const categories = ["CAFE", "BOOKSTORE", "TRANSPORT", "GYM", "RESTAURANT", "OTHER"];

export function MerchantManagement() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", category: "CAFE", ownerId: "", commissionPercent: "10" });

  const load = async () => {
    const response = await fetch("/api/admin/merchants");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Could not load merchant partners");
    setMerchants(data.merchants);
    setVendors(data.vendors);
  };

  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  const updateMerchant = async (merchant: Merchant, updates: Record<string, unknown>) => {
    setSaving(true); setError("");
    try {
      const response = await fetch(`/api/admin/merchants/${merchant.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updates) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not update merchant");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update merchant"); }
    finally { setSaving(false); }
  };

  const createMerchant = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch("/api/admin/merchants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.name, category: form.category, ownerId: form.ownerId || null, commissionRate: Number(form.commissionPercent) / 100 }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create merchant");
      setForm({ name: "", category: "CAFE", ownerId: "", commissionPercent: "10" });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create merchant"); }
    finally { setSaving(false); }
  };

  return <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-700 dark:bg-zinc-800">
    <h2 className="mb-4 text-xl font-semibold">Merchant partners</h2>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}
    <form onSubmit={createMerchant} className="mb-6 grid gap-3 rounded-lg bg-zinc-50 p-4 dark:bg-zinc-900 sm:grid-cols-2 lg:grid-cols-5">
      <input required maxLength={140} placeholder="Merchant name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded border p-2 dark:bg-zinc-800" />
      <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded border p-2 dark:bg-zinc-800">{categories.map((category) => <option key={category}>{category}</option>)}</select>
      <select value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })} className="rounded border p-2 dark:bg-zinc-800"><option value="">No vendor account</option>{vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name || vendor.email}</option>)}</select>
      <label className="flex items-center gap-2 rounded border px-2 text-sm">Commission % <input required type="number" min="0" max="100" step="0.1" value={form.commissionPercent} onChange={(e) => setForm({ ...form, commissionPercent: e.target.value })} className="w-20 rounded p-1 dark:bg-zinc-800" /></label>
      <button disabled={saving} className="rounded bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50">Add partner</button>
    </form>
    {merchants.length === 0 ? <p className="text-sm text-zinc-500">No merchant partners yet.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b dark:border-zinc-700"><th className="p-3">Merchant</th><th className="p-3">Vendor account</th><th className="p-3">Commission</th><th className="p-3">Payments</th><th className="p-3">Status</th></tr></thead><tbody>{merchants.map((merchant) => <tr key={merchant.id} className="border-b dark:border-zinc-700"><td className="p-3 font-medium">{merchant.name}<div className="text-xs text-zinc-500">{merchant.category}</div></td><td className="p-3"><select disabled={saving} value={merchant.ownerId ?? ""} onChange={(e) => updateMerchant(merchant, { ownerId: e.target.value || null })} className="max-w-52 rounded border p-2 dark:bg-zinc-900"><option value="">Unassigned</option>{vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name || vendor.email}</option>)}</select></td><td className="p-3"><select disabled={saving} value={merchant.commissionRate} onChange={(e) => updateMerchant(merchant, { commissionRate: Number(e.target.value) })} className="rounded border p-2 dark:bg-zinc-900">{[0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3].map((rate) => <option key={rate} value={rate}>{rate * 100}%</option>)}</select></td><td className="p-3">{merchant._count.transactions}</td><td className="p-3"><button disabled={saving} onClick={() => updateMerchant(merchant, { isActive: !merchant.isActive })} className={`rounded px-3 py-1 text-xs font-semibold ${merchant.isActive ? "bg-green-100 text-green-800" : "bg-zinc-200 text-zinc-700"}`}>{merchant.isActive ? "Active" : "Inactive"}</button></td></tr>)}</tbody></table></div>}
  </section>;
}
