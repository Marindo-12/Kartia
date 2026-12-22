"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const categories = ["BOOKS", "CREATIONS", "SERVICES", "TICKETS", "OTHER"];

type Listing = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  price: number;
  stock: number;
  images: string[];
  moderationStatus: string;
  rejectionReason: string | null;
  createdAt: Date | string;
};
type ListingResponse = { product?: Listing; error?: string };

export default function StoreSellClient({ listings, embedded = false, onClose }: { listings: Listing[]; embedded?: boolean; onClose?: () => void }) {
  const router = useRouter();
  const [sellerListings, setSellerListings] = useState(listings);
  const [images, setImages] = useState<string[]>([]);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", price: "", stock: "1", category: "OTHER" });

  function resetForm() {
    setEditingId(null);
    setForm({ name: "", description: "", price: "", stock: "1", category: "OTHER" });
    setImages([]);
  }

  function editListing(listing: Listing) {
    setEditingId(listing.id);
    setForm({
      name: listing.name,
      description: listing.description ?? "",
      price: String(listing.price),
      stock: String(listing.stock),
      category: listing.category && categories.includes(listing.category) ? listing.category : "OTHER",
    });
    setImages(listing.images);
    setMessage(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch(
        editingId ? `/api/store/products/${editingId}` : "/api/store/products",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, price: Number(form.price), stock: Number(form.stock), images }),
        },
      );
      const data: ListingResponse = await response.json();
      if (!response.ok) throw new Error(data.error || "Impossible de créer l’annonce");
      if (!data.product) throw new Error("L’annonce a été créée, mais ses informations sont manquantes.");
      const savedListing = data.product;
      setSellerListings((current) => [savedListing, ...current.filter((item) => item.id !== savedListing.id)]);
      setMessage({
        type: "success",
        text: editingId
          ? savedListing.moderationStatus === "PENDING"
            ? "Annonce modifiée. Elle est en attente d’une nouvelle validation."
            : "Modifications enregistrées."
          : savedListing.moderationStatus === "PENDING"
            ? "Annonce enregistrée. Elle apparaîtra dans la boutique après validation par un administrateur."
            : "Annonce publiée dans la boutique.",
      });
      resetForm();
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Erreur" });
    } finally {
      setSubmitting(false);
    }
  }

  async function addImages(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(event.target.files ?? []).slice(0, 5 - images.length);
    try {
      const loaded = await Promise.all(files.map((file) => new Promise<string>((resolve, reject) => {
        if (!file.type.match(/^image\/(jpeg|png|webp)$/) || file.size > 1024 * 1024) return reject(new Error("Images JPEG, PNG ou WebP de moins de 1 Mo."));
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Lecture de l’image impossible."));
        reader.readAsDataURL(file);
      })));
      setImages((current) => [...current, ...loaded].slice(0, 5));
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Impossible de charger l’image." });
    } finally {
      input.value = "";
    }
  }

  async function deleteListing(listing: Listing) {
    if (!window.confirm(`Supprimer l’annonce « ${listing.name} » ?`)) return;
    setDeletingId(listing.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/store/products/${listing.id}`, { method: "DELETE" });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error || "Impossible de supprimer l’annonce");
      setSellerListings((current) => current.filter((item) => item.id !== listing.id));
      if (editingId === listing.id) resetForm();
      setMessage({ type: "success", text: "Annonce supprimée." });
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Erreur" });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className={embedded ? "max-h-[88vh] overflow-y-auto rounded-2xl bg-white p-6 dark:bg-zinc-900" : "min-h-screen bg-zinc-50 p-4 dark:bg-zinc-950"}>
      <section className={embedded ? "" : "mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-sm dark:bg-zinc-900"}>
        <header className="mb-5 flex items-center justify-between gap-4">
          <div><h1 className="text-xl font-bold text-zinc-900 dark:text-white">{editingId ? "Modifier une annonce" : "Vendre un produit"}</h1><p className="mt-1 text-sm text-zinc-500">Ajoutez une photo, une description, un prix et le stock.</p></div>
          {embedded ? <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">Fermer</button> : <a href="/store" className="text-sm text-teal-700">Boutique</a>}
        </header>
        {message && (
          <div className={`mb-4 rounded-lg p-3 text-sm ${message.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
            <p role={message.type === "success" ? "status" : "alert"}>{message.text}</p>
            {message.type === "success" && embedded && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="mt-2 font-semibold underline underline-offset-2"
              >
                Voir dans la boutique
              </button>
            )}
          </div>
        )}
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-medium">Nom<input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" /></label>
          <label className="block text-sm font-medium">Description<textarea required maxLength={2000} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" /></label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-medium">Prix (points)<input type="number" required min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" /></label>
            <label className="text-sm font-medium">Stock<input type="number" required min="1" max="10000" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700" /></label>
            <label className="text-sm font-medium">Catégorie<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900">{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
          </div>
          <label className="block text-sm font-medium">Images (5 maximum, 1 Mo par image)<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => void addImages(e)} className="mt-1 block w-full text-sm" /></label>
          <div className="flex flex-wrap gap-2">
            {images.map((image, index) => (
              <div key={`${image.slice(0, 32)}-${index}`} className="relative">
                <img src={image} alt={`Aperçu ${index + 1}`} className="size-20 rounded-lg object-cover" />
                <button
                  type="button"
                  aria-label={`Supprimer l’image ${index + 1}`}
                  onClick={() => setImages((current) => current.filter((_, currentIndex) => currentIndex !== index))}
                  className="absolute -right-2 -top-2 rounded-full bg-zinc-900 px-2 py-1 text-xs text-white"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            {editingId && (
              <button type="button" onClick={resetForm} className="flex-1 rounded-lg border border-zinc-300 px-4 py-3 font-semibold dark:border-zinc-700">
                Annuler
              </button>
            )}
            <button disabled={submitting} className="w-full rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-50">
              {submitting ? "Enregistrement…" : editingId ? "Enregistrer les modifications" : "Soumettre l’annonce"}
            </button>
          </div>
        </form>
        {sellerListings.length > 0 && (
          <div className="mt-7 border-t border-zinc-200 pt-5 dark:border-zinc-700">
            <h2 className="font-semibold">Mes annonces</h2>
            <ul className="mt-3 space-y-3">
              {sellerListings.map((item) => {
                const statusLabel = item.moderationStatus === "APPROVED"
                  ? "Publié"
                  : item.moderationStatus === "REJECTED"
                    ? "Refusé"
                    : "En attente de validation";

                return (
                  <li key={item.id} className="rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-700">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{item.name}</span>
                      <span>{statusLabel}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {item.images.map((image, index) => (
                        <img
                          key={`${item.id}-${index}`}
                          src={image}
                          alt={`${item.name}, image ${index + 1}`}
                          loading="lazy"
                          className="size-16 rounded-md object-cover"
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-zinc-500">{item.price} pts · Stock : {item.stock}</p>
                    {item.rejectionReason && <p className="mt-1 text-rose-700">{item.rejectionReason}</p>}
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => editListing(item)}
                        disabled={submitting || deletingId !== null}
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteListing(item)}
                        disabled={submitting || deletingId !== null}
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        {deletingId === item.id ? "Suppression…" : "Supprimer"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
