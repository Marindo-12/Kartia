"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const categories = ["BOOKS", "CREATIONS", "SERVICES", "TICKETS", "OTHER"];

type Listing = { id: string; name: string; category: string | null; price: number; stock: number; moderationStatus: string; rejectionReason: string | null; createdAt: Date };

export default function StoreSellClient({ listings, embedded = false, onClose }: { listings: Listing[]; embedded?: boolean; onClose?: () => void }) {
  const router = useRouter();
  const [images, setImages] = useState<string[]>([]);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", price: "", stock: "1", category: "OTHER" });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/store/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, price: Number(form.price), stock: Number(form.stock), images }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Impossible de créer l’annonce");
      setMessage({ type: "success", text: "Annonce envoyée pour modération." });
      setForm({ name: "", description: "", price: "", stock: "1", category: "OTHER" });
      setImages([]);
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Erreur" });
    } finally {
      setSubmitting(false);
    }
  }

  async function addImages(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, 5 - images.length);
    const loaded = await Promise.all(files.map((file) => new Promise<string>((resolve, reject) => {
      if (!file.type.match(/^image\/(jpeg|png|webp)$/) || file.size > 1024 * 1024) return reject(new Error("Images JPEG, PNG ou WebP de moins de 1 Mo."));
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Lecture de l’image impossible."));
      reader.readAsDataURL(file);
    })));
    setImages((current) => [...current, ...loaded].slice(0, 5));
  }

  return (
    <div className={embedded ? "max-h-[88vh] overflow-y-auto rounded-2xl bg-white p-6 dark:bg-zinc-900" : "min-h-screen bg-zinc-50 p-4 dark:bg-zinc-950"}>
      <section className={embedded ? "" : "mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-sm dark:bg-zinc-900"}>
        <header className="mb-5 flex items-center justify-between gap-4">
          <div><h1 className="text-xl font-bold text-zinc-900 dark:text-white">Vendre un produit</h1><p className="mt-1 text-sm text-zinc-500">Ajoutez une photo, une description, un prix et le stock.</p></div>
          {embedded ? <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">Fermer</button> : <a href="/store" className="text-sm text-teal-700">Boutique</a>}
        </header>
        {message && <p role="status" className={`mb-4 rounded-lg p-3 text-sm ${message.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{message.text}</p>}
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-medium">Nom<input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" /></label>
          <label className="block text-sm font-medium">Description<textarea required maxLength={2000} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" /></label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-medium">Prix (points)<input type="number" required min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" /></label>
            <label className="text-sm font-medium">Stock<input type="number" required min="1" max="10000" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" /></label>
            <label className="text-sm font-medium">Catégorie<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900">{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
          </div>
          <label className="block text-sm font-medium">Images (5 maximum, 1 Mo par image)<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => void addImages(e)} className="mt-1 block w-full text-sm" /></label>
          <div className="flex flex-wrap gap-2">{images.map((image, index) => <img key={index} src={image} alt={`Aperçu ${index + 1}`} className="size-20 rounded-lg object-cover" />)}</div>
          <button disabled={submitting} className="w-full rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-50">{submitting ? "Envoi…" : "Soumettre l’annonce"}</button>
        </form>
        {!embedded && <div className="mt-7"><h2 className="font-semibold">Mes annonces</h2>{listings.map((item) => <p key={item.id} className="mt-2 text-sm">{item.name} · {item.price} pts · {item.moderationStatus}</p>)}</div>}
      </section>
    </div>
  );
}
