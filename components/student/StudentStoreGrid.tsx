"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowUpRight, Search, ShoppingBag } from "lucide-react";
import { StudentCard } from "./StudentShell";

type Product = { id: string; name: string; description: string | null; price: number; stock: number; category: string | null; isStudentListing: boolean; images: string[]; seller: { name: string } };
const formatPoints = (points: number) => new Intl.NumberFormat("fr-FR").format(points);

export function StudentStoreGrid({ products, balance }: { products: Product[]; balance: number }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sellerType, setSellerType] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const categories = [...new Set(products.map((product) => product.category).filter((value): value is string => Boolean(value)))];
  const filtered = useMemo(() => products.filter((product) => {
    const matchesQuery = `${product.name} ${product.description ?? ""}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (category === "all" || product.category === category) && (sellerType === "all" || (sellerType === "student") === product.isStudentListing);
  }), [products, query, category, sellerType]);

  async function purchase(product: Product) {
    setBusy(product.id); setMessage(null);
    try {
      const response = await fetch("/api/store/buy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: product.id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "L’achat n’a pas pu être effectué.");
      setMessage({ kind: "success", text: `Commande confirmée : ${product.name} · ${formatPoints(product.price)} points.` });
      router.refresh();
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Une erreur est survenue." });
    } finally { setBusy(null); }
  }

  return <>
    <div className="student-store-filters">
      <label className="student-store-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher dans la boutique" /></label>
      <select aria-label="Filtrer par catégorie" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">Toutes les catégories</option>{categories.map((item) => <option value={item} key={item}>{item.toLowerCase()}</option>)}</select>
      <select aria-label="Filtrer par vendeur" value={sellerType} onChange={(event) => setSellerType(event.target.value)}><option value="all">Tous les vendeurs</option><option value="official">Boutique campus</option><option value="student">Étudiants</option></select>
    </div>
    {message && <p role="status" className={`student-store-message ${message.kind}`}>{message.text}</p>}
    {filtered.length ? <div className="student-store-grid">{filtered.map((product) => <StudentCard className="student-store-product" key={product.id}>
      <div className="student-store-image">{product.images[0] ? <Image src={product.images[0]} alt={product.name} width={600} height={400} unoptimized /> : <ShoppingBag size={28} />}</div>
      <div className="student-store-product-meta"><span className={`student-pill ${product.isStudentListing ? "" : "green"}`}>{product.isStudentListing ? "Vendeur étudiant" : "Boutique campus"}</span><span>{product.stock} disponible{product.stock === 1 ? "" : "s"}</span></div>
      <h2>{product.name}</h2><p className="student-store-description">{product.description || "Aucune description renseignée."}</p>
      <div className="student-store-product-bottom"><div><strong>{formatPoints(product.price)}</strong><span> points</span></div><button className="student-button primary" onClick={() => purchase(product)} disabled={busy === product.id || product.price > balance || product.stock < 1}>{busy === product.id ? "Validation…" : product.price > balance ? "Solde insuffisant" : "Acheter"}<ArrowUpRight size={13} /></button></div>
      <p className="student-store-seller">Proposé par {product.seller.name}{product.category ? ` · ${product.category.toLowerCase()}` : ""}</p>
    </StudentCard>)}</div> : <StudentCard><p className="student-empty">Aucun article ne correspond à ces filtres.</p></StudentCard>}
  </>;
}
