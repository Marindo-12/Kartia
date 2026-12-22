"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { getStoreProductImageCandidates } from "@/lib/storeImages";
import StoreSellClient from "@/app/store/sell/StoreSellClient";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Coins,
  Hash,
  Loader2,
  Minus,
  Package,
  PackageCheck,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tag,
  Trash2,
  Truck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/*  Types & helpers                                                           */
/* -------------------------------------------------------------------------- */

export type StoreProduct = {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string | null;
  images: string[];
  description: string | null;
  sellerName: string | null;
  sellerId: string;
  moderationStatus: string;
};

type OrderItem = { productId: string; quantity: number };

export type PurchaseOrder = {
  id: string;
  total: number;
  quantity: number;
  createdAt: string;
  deliveryStatus: string;
  product: {
    name: string;
    price: number;
    description?: string | null;
    images: string[];
  };
};

type ReceiptData = {
  signature: string;
  purchasedAt: string;
  quantity: number;
  total: number;
};

const nf = new Intl.NumberFormat("fr-FR");
const pts = (n: number) => `${nf.format(n)} pts`;

async function submitOrder(items: OrderItem[]) {
  const res = await fetch("/api/store/buy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? data?.message ?? "L'achat a échoué. Réessayez.");
  return data.orders as Array<{ id: string }>;
}

/** Échap ferme + blocage du scroll. onClose est stocké dans une ref pour éviter
 *  de ré-enregistrer l'écouteur à chaque rendu. */
function useOverlay(open: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);
}

function ProductImage({ product, className = "" }: { product: StoreProduct; className?: string }) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const candidates = getStoreProductImageCandidates(product);
  const src = candidates.find((candidate) => !failedSources.includes(candidate));
  if (!src) {
    return (
      <div className={`grid place-items-center text-slate-300 ${className}`}>
        <ShoppingBag size={40} strokeWidth={1.4} />
      </div>
    );
  }
  return (
    <div className={`relative ${className}`}>
      <Image
        key={src}
        src={src}
        alt={product.name}
        fill
        unoptimized
        sizes="(min-width: 1024px) 320px, (min-width: 640px) 45vw, 90vw"
        className="object-contain p-4"
        onError={() => setFailedSources((failed) => [...failed, src])}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Composant principal                                                       */
/* -------------------------------------------------------------------------- */

export function StudentStoreGrid({ products, balance, userId }: { products: StoreProduct[]; balance: number; userId: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [lastOrderIds, setLastOrderIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [sellOpen, setSellOpen] = useState(false);
  const [purchasesOpen, setPurchasesOpen] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
  const [purchasesError, setPurchasesError] = useState<string | null>(null);
  const [purchasesLoading, setPurchasesLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  async function openPurchases() {
    setPurchasesOpen(true);
    setPurchasesError(null);
    setReceiptError(null);
    setPurchasesLoading(true);
    setPurchases([]);
    try {
      const response = await fetch("/api/store/orders?type=purchases");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Impossible de charger vos achats");
      setPurchases(data.orders ?? []);
    } catch (error) {
      setPurchasesError(error instanceof Error ? error.message : "Impossible de charger vos achats");
    } finally {
      setPurchasesLoading(false);
    }
  }

  async function downloadReceipt(order: PurchaseOrder) {
    try {
      setReceiptError(null);
      setDownloadingId(order.id);
      const response = await fetch(`/api/store/orders/${order.id}/receipt`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Certificat indisponible");
      await generateCertificatePDF(order, data.receipt as ReceiptData);
    } catch (error) {
      setReceiptError(error instanceof Error ? error.message : "Certificat indisponible");
    } finally {
      setDownloadingId(null);
    }
  }

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean) as string[])).sort(),
    [products],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q) || (p.category ?? "").toLowerCase().includes(q)),
    );
  }, [products, query, category]);

  const lines = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, quantity]) => ({ product: productMap.get(id), quantity }))
        .filter((l): l is { product: StoreProduct; quantity: number } => Boolean(l.product)),
    [cart, productMap],
  );
  const cartCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const cartTotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);

  const selected = selectedId ? productMap.get(selectedId) ?? null : null;

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(t);
  }, [notice]);

  function addToCart(product: StoreProduct, quantity = 1) {
    setCart((prev) => ({ ...prev, [product.id]: Math.min(product.stock, (prev[product.id] ?? 0) + quantity) }));
    setNotice(`« ${product.name} » ajouté au panier`);
  }

  function setLineQuantity(id: string, quantity: number) {
    const product = productMap.get(id);
    if (!product) return;
    setCart((prev) => {
      const next = { ...prev };
      if (quantity <= 0) delete next[id];
      else next[id] = Math.min(product.stock, quantity);
      return next;
    });
  }

  async function placeOrder(items: OrderItem[]) {
    const orders = await submitOrder(items);
    setLastOrderIds(orders.map((order) => order.id));
    setCart({});
    router.refresh();
  }

  return (
    <>
      {/* Barre d'outils */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative block w-full sm:max-w-xs">
            <span className="sr-only">Rechercher un produit</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un produit…"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition-shadow placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0" role="tablist" aria-label="Catégories">
            {["all", ...categories].map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={category === c}
                onClick={() => setCategory(c)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition-colors ${
                  category === c ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100"
                }`}
              >
                {c === "all" ? "Tout" : c.toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setSellOpen(true);
            }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white outline-none transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <Store size={16} />
            Vendre un produit
          </button>
          <Link
            href="/store/sell"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            Mes annonces
          </Link>
          <button
            type="button"
            onClick={openPurchases}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <Package size={16} className="text-slate-500" />
            Mes achats
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white outline-none transition-colors hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <ShoppingCart size={16} />
            Mon panier
            {cartCount > 0 && (
              <span className="grid min-w-5 place-items-center rounded-full bg-teal-500 px-1.5 text-xs font-bold tabular-nums text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Grille produits */}
      {filtered.length ? (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => {
            const inCart = cart[product.id] ?? 0;
            const lowStock = product.stock <= 3;
            const isOwnProduct = product.sellerId === userId;
            return (
              <li key={product.id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                <button
                  type="button"
                  onClick={() => setSelectedId(product.id)}
                  aria-label={`Voir ${product.name}`}
                  className="block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600"
                >
                  <div className="relative bg-gradient-to-b from-slate-50 to-slate-100">
                    <ProductImage product={product} className="aspect-[4/3] transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
                    {lowStock && (
                      <span className="absolute left-3 top-3 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        Plus que {product.stock}
                      </span>
                    )}
                    {isOwnProduct && product.moderationStatus === "PENDING" && (
                      <span className="absolute right-3 top-3 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        En attente de validation
                      </span>
                    )}
                  </div>
                  <div className="p-4 pb-2">
                    {product.category && <p className="text-xs font-medium capitalize text-slate-400">{product.category.toLowerCase()}</p>}
                    <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900">{product.name}</h3>
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
                      {product.description?.trim() || "Aucune description disponible."}
                    </p>
                    {product.sellerName && (
                      <p className="mt-2 truncate text-xs text-slate-400">Vendu par {product.sellerName}</p>
                    )}
                    {isOwnProduct && product.moderationStatus === "PENDING" && (
                      <p className="mt-2 text-xs font-medium text-amber-700">Visible uniquement par vous jusqu’à son approbation.</p>
                    )}
                  </div>
                </button>
                <div className="mt-auto flex items-center justify-between gap-2 p-4 pt-3">
                  <div>
                    <p className="font-display text-lg font-bold tabular-nums text-teal-700">{pts(product.price)}</p>
                    <p className="text-xs text-slate-500">
                      {product.stock} disponible{product.stock === 1 ? "" : "s"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addToCart(product)}
                    disabled={isOwnProduct || product.moderationStatus !== "APPROVED" || inCart >= product.stock}
                    aria-label={`Ajouter ${product.name} au panier`}
                    className="grid size-9 place-items-center rounded-lg bg-teal-50 text-teal-700 outline-none transition-colors hover:bg-teal-100 focus-visible:ring-2 focus-visible:ring-teal-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {inCart > 0 ? <span className="text-xs font-bold tabular-nums">{inCart}</span> : <Plus size={18} />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="grid place-items-center rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-16 text-center">
          <Store size={32} className="text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-700">Aucun produit ne correspond à votre recherche</p>
          <button type="button" onClick={() => { setQuery(""); setCategory("all"); }} className="mt-2 text-sm font-medium text-teal-700 hover:text-teal-900">
            Réinitialiser les filtres
          </button>
        </div>
      )}

      {/* Popup produit */}
      {selected && (
        <ProductModal
          key={selected.id}
          product={selected}
          balance={balance}
          userId={userId}
          inCart={cart[selected.id] ?? 0}
          onClose={() => setSelectedId(null)}
          onAdd={(qty) => { addToCart(selected, qty); setSelectedId(null); }}
          onBuyNow={(qty) => placeOrder([{ productId: selected.id, quantity: qty }])}
        />
      )}

      {sellOpen && <SellModal onClose={() => setSellOpen(false)} />}

      {purchasesOpen && (
        <PurchasesModal
          orders={purchases}
          loading={purchasesLoading}
          error={purchasesError}
          receiptError={receiptError}
          downloadingId={downloadingId}
          onDownloadReceipt={downloadReceipt}
          onRetry={openPurchases}
          onClose={() => setPurchasesOpen(false)}
        />
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        lines={lines}
        total={cartTotal}
        balance={balance}
        onQuantity={setLineQuantity}
        onCheckout={async () => {
          await placeOrder(lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })));
        }}
        orderIds={lastOrderIds}
      />

      {notice && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {notice}
        </div>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Modale "Vendre un produit"                                                */
/* -------------------------------------------------------------------------- */

function SellModal({ onClose }: { onClose: () => void }) {
  useOverlay(true, onClose);
  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <StoreSellClient embedded listings={[]} onClose={onClose} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Modale "Mes achats"                                                       */
/* -------------------------------------------------------------------------- */

function DeliveryBadge({ status }: { status: string }) {
  const s = status.toUpperCase();
  const base = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold";
  if (s === "DELIVERED" || s === "LIVRE" || s === "LIVREE")
    return <span className={`${base} bg-emerald-50 text-emerald-700`}><PackageCheck size={13} /> Livré</span>;
  if (s === "SHIPPED" || s === "EXPEDIE" || s === "EXPEDIEE")
    return <span className={`${base} bg-blue-50 text-blue-700`}><Truck size={13} /> Expédié</span>;
  if (s === "CANCELLED" || s === "ANNULE" || s === "ANNULEE")
    return <span className={`${base} bg-rose-50 text-rose-700`}><XCircle size={13} /> Annulé</span>;
  return <span className={`${base} bg-amber-50 text-amber-700`}><Clock size={13} /> En attente</span>;
}

function PurchasesModal({
  orders,
  loading,
  error,
  receiptError,
  downloadingId,
  onDownloadReceipt,
  onRetry,
  onClose,
}: {
  orders: PurchaseOrder[];
  loading: boolean;
  error: string | null;
  receiptError: string | null;
  downloadingId: string | null;
  onDownloadReceipt: (order: PurchaseOrder) => void;
  onRetry: () => void;
  onClose: () => void;
}) {
  useOverlay(true, onClose);
  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="purchases-title"
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700">
            <Package size={20} />
          </span>
          <h2 id="purchases-title" className="flex-1 font-display text-xl font-bold text-slate-900">
            Mes achats
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="grid size-9 place-items-center rounded-lg text-slate-400 outline-none transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <X size={18} />
          </button>
        </div>

        {loading && (
          <div className="mt-8 grid place-items-center pb-6 text-center">
            <Loader2 size={32} className="animate-spin text-teal-700" />
            <p className="mt-3 text-sm text-slate-500">Chargement de vos achats…</p>
          </div>
        )}

        {!loading && error && (
          <div className="mt-4">
            <p role="alert" className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle size={16} className="shrink-0" /> {error}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 text-sm font-medium text-teal-700 hover:text-teal-900"
            >
              Réessayer
            </button>
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="mt-8 grid place-items-center pb-6 text-center">
            <Package size={36} className="text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">Aucun achat enregistré pour le moment.</p>
          </div>
        )}

        {receiptError && <p role="alert" className="mt-3 text-sm text-rose-700">{receiptError}</p>}

        {!loading && (
          <div className="mt-4 space-y-3">
            {orders.map((order) => {
              const isDownloading = downloadingId === order.id;
              return (
                <article key={order.id} className="flex gap-4 rounded-xl border border-slate-200 p-4">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {order.product.images[0] ? (
                      <Image
                        src={order.product.images[0]}
                        alt={order.product.name}
                        fill
                        unoptimized
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-slate-300">
                        <ShoppingBag size={24} strokeWidth={1.4} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-semibold text-slate-900">{order.product.name}</h3>
                      <DeliveryBadge status={order.deliveryStatus} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">{order.product.description || "Aucune description"}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      {order.quantity} × {nf.format(order.product.price)} pts · {new Date(order.createdAt).toLocaleDateString("fr-FR")}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                      <Hash size={11} /> Référence {order.id}
                    </p>
                    <button
                      type="button"
                      onClick={() => onDownloadReceipt(order)}
                      disabled={isDownloading}
                      className="mt-3 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isDownloading ? <Loader2 size={14} className="animate-spin" /> : <ReceiptText size={14} />}
                      {isDownloading ? "Génération du PDF…" : "Télécharger le certificat PDF"}
                    </button>
                  </div>
                  <strong className="shrink-0 tabular-nums text-teal-700">{pts(order.total)}</strong>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Popup produit                                                             */
/* -------------------------------------------------------------------------- */

function QuantityStepper({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Diminuer la quantité" className="grid size-9 place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-30">
        <Minus size={15} />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Augmenter la quantité" className="grid size-9 place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-30">
        <Plus size={15} />
      </button>
    </div>
  );
}

function ProductModal({
  product,
  balance,
  userId,
  inCart,
  onClose,
  onAdd,
  onBuyNow,
}: {
  product: StoreProduct;
  balance: number;
  userId: string;
  inCart: number;
  onClose: () => void;
  onAdd: (qty: number) => void;
  onBuyNow: (qty: number) => Promise<void>;
}) {
  const [qty, setQty] = useState(1);
  const [status, setStatus] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useOverlay(true, onClose);
  useEffect(() => dialogRef.current?.focus(), []);

  const total = product.price * qty;
  const missing = total - balance;
  const canAfford = missing <= 0;
  const maxBuyNow = Math.max(1, product.stock);
  const maxAddable = Math.max(0, product.stock - inCart);
  const isOwnProduct = product.sellerId === userId;
  const isPendingProduct = isOwnProduct && product.moderationStatus === "PENDING";
  const lowStock = product.stock <= 3;

  useEffect(() => {
    setQty((q) => Math.min(Math.max(1, q), maxBuyNow));
  }, [maxBuyNow]);

  async function buy() {
    setStatus("pending");
    setError(null);
    try {
      await onBuyNow(qty);
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "L'achat a échoué.");
      setStatus("idle");
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4 sm:p-6">
      <button type="button" aria-label="Fermer" onClick={onClose} className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" tabIndex={-1} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-title"
        tabIndex={-1}
        className="relative w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl outline-none"
      >
        <div className="absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-400" aria-hidden />

        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-3 top-3 z-20 grid size-9 place-items-center rounded-full bg-white/90 text-slate-600 shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-white hover:text-slate-900"
        >
          <X size={18} />
        </button>

        {status === "done" ? (
          <div className="flex flex-col items-center px-6 py-12 text-center sm:px-12">
            <span className="relative grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-20 motion-safe:animate-ping" aria-hidden />
              <CheckCircle2 size={36} className="relative" />
            </span>
            <h2 className="mt-5 font-display text-2xl font-bold text-slate-900">Achat confirmé</h2>
            <p className="mt-1 text-sm text-slate-500">Votre commande a été enregistrée et vos points débités.</p>

            <div className="mt-6 w-full max-w-sm divide-y divide-slate-100 rounded-2xl border border-slate-200 text-left text-sm">
              <div className="flex items-center gap-3 p-3.5">
                <ShoppingBag size={16} className="shrink-0 text-slate-400" />
                <span className="min-w-0 flex-1 truncate text-slate-600">Produit</span>
                <strong className="truncate text-slate-900">{product.name}</strong>
              </div>
              <div className="flex items-center gap-3 p-3.5">
                <Hash size={16} className="shrink-0 text-slate-400" />
                <span className="flex-1 text-slate-600">Quantité</span>
                <strong className="tabular-nums text-slate-900">{qty}</strong>
              </div>
              <div className="flex items-center gap-3 p-3.5">
                <Coins size={16} className="shrink-0 text-slate-400" />
                <span className="flex-1 text-slate-600">Total payé</span>
                <strong className="tabular-nums text-teal-700">{pts(total)}</strong>
              </div>
            </div>

            <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
              <Link
                href="/store/orders"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white outline-none transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              >
                <ReceiptText size={16} />
                Voir mes achats et reçus
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900"
              >
                Continuer mes achats
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-[1.05fr_1fr]">
            <div className="relative bg-gradient-to-b from-slate-50 to-slate-100">
              <ProductImage product={product} className="aspect-square h-full min-h-64 w-full md:aspect-auto" />
              {product.category && (
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold capitalize text-teal-700 shadow-sm ring-1 ring-slate-200 backdrop-blur">
                  <Tag size={12} />
                  {product.category.toLowerCase()}
                </span>
              )}
              <span
                className={`absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ring-1 backdrop-blur ${
                  lowStock ? "bg-amber-50/95 text-amber-800 ring-amber-200" : "bg-white/90 text-slate-600 ring-slate-200"
                }`}
              >
                <Package size={12} />
                {product.stock} en stock{lowStock ? ` — plus que ${product.stock} !` : ""}
              </span>
            </div>

            <div className="flex flex-col p-6 sm:p-8">
              <h2 id="product-title" className="pr-8 font-display text-2xl font-bold tracking-tight text-slate-900">
                {product.name}
              </h2>

              {product.sellerName && (
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500">
                    <Store size={13} />
                  </span>
                  Vendu par <span className="font-medium text-slate-700">{product.sellerName}</span>
                </p>
              )}

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                {product.description || "Aucune description fournie pour ce produit."}
              </p>

              {isPendingProduct && (
                <p role="status" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Cette annonce est visible uniquement par vous jusqu’à son approbation.
                </p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700">
                    <Coins size={17} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Prix unitaire</p>
                    <p className="font-semibold tabular-nums text-slate-900">{pts(product.price)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700">
                    <Wallet size={17} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Votre solde</p>
                    <p className="font-semibold tabular-nums text-slate-900">{pts(balance)}</p>
                  </div>
                </div>
              </div>

              <div className="mt-auto pt-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Qté</span>
                    <QuantityStepper value={qty} max={maxBuyNow} onChange={(n) => setQty(Math.max(1, Math.min(maxBuyNow, n)))} />
                  </div>
                  <p className="font-display text-2xl font-bold tabular-nums text-teal-700">{pts(total)}</p>
                </div>

                {!canAfford && (
                  <p className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                    <AlertCircle size={14} className="shrink-0" /> Solde insuffisant : il vous manque {pts(missing)}
                  </p>
                )}
                {error && (
                  <p role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    <AlertCircle size={14} className="shrink-0" /> {error}
                  </p>
                )}

                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={buy}
                    disabled={isOwnProduct || !canAfford || status === "pending"}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white outline-none transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {status === "pending" ? <Loader2 size={16} className="animate-spin" /> : <ShoppingBag size={16} />}
                    {isOwnProduct ? "C'est votre annonce" : "Acheter maintenant"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdd(Math.min(qty, maxAddable))}
                    disabled={isOwnProduct || maxAddable <= 0}
                    aria-label="Ajouter au panier"
                    title="Ajouter au panier"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-teal-600 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                  >
                    <ShoppingCart size={16} />
                    <span className="sm:hidden">Ajouter au panier</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Panier                                                                    */
/* -------------------------------------------------------------------------- */

function CartDrawer({
  open,
  onClose,
  lines,
  total,
  balance,
  onQuantity,
  onCheckout,
  orderIds,
}: {
  open: boolean;
  onClose: () => void;
  lines: { product: StoreProduct; quantity: number }[];
  total: number;
  balance: number;
  onQuantity: (id: string, quantity: number) => void;
  onCheckout: () => Promise<void>;
  orderIds: string[];
}) {
  const [status, setStatus] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  function close() {
    setStatus("idle");
    setError(null);
    onClose();
  }

  useOverlay(open, close);

  const missing = total - balance;
  const canCheckout = lines.length > 0 && missing <= 0 && status !== "pending";

  if (!open) return null;

  async function checkout() {
    setStatus("pending");
    setError(null);
    try {
      await onCheckout();
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "L'achat a échoué.");
      setStatus("idle");
    }
  }

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Fermer le panier"
        onClick={close}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Mon panier"
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
            <ShoppingCart size={18} className="text-teal-700" />
            Mon panier
          </h2>
          <button type="button" onClick={close} aria-label="Fermer" className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </header>

        {status === "done" ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <span className="relative grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-20 motion-safe:animate-ping" aria-hidden />
              <CheckCircle2 size={36} className="relative" />
            </span>
            <h3 className="mt-4 font-display text-xl font-bold text-slate-900">Commande confirmée</h3>
            <p className="mt-1 text-sm text-slate-500">Vos points ont été débités. Votre reçu signé est disponible dans Mes achats.</p>
            <p className="mt-3 flex items-center gap-1 text-xs text-slate-500">
              <Hash size={11} /> Références : {orderIds.join(", ")}
            </p>
            <Link
              href="/store/orders"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
            >
              <ReceiptText size={16} />
              Voir mes achats et reçus
            </Link>
            <button type="button" onClick={close} className="mt-3 text-sm font-medium text-slate-600 hover:text-slate-900">
              Retour à la boutique
            </button>
          </div>
        ) : lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingCart size={36} className="text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">Votre panier est vide</p>
            <p className="mt-1 text-sm text-slate-500">Ajoutez des produits pour les retrouver ici.</p>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
              {lines.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-3 py-4">
                  <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    <ProductImage product={product} className="size-full" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 text-sm font-semibold text-slate-900">{product.name}</p>
                      <button type="button" onClick={() => onQuantity(product.id, 0)} aria-label={`Retirer ${product.name}`} className="shrink-0 text-slate-400 hover:text-rose-600">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <QuantityStepper value={quantity} max={product.stock} onChange={(n) => onQuantity(product.id, n)} />
                      <p className="text-sm font-semibold tabular-nums text-teal-700">{pts(product.price * quantity)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="shrink-0 space-y-2 border-t border-slate-100 bg-slate-50 p-5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span className="flex items-center gap-1.5"><Coins size={14} className="text-slate-400" /> Total</span>
                <strong className="tabular-nums text-slate-900">{pts(total)}</strong>
              </div>
              <div className="flex justify-between text-slate-600">
                <span className="flex items-center gap-1.5"><Wallet size={14} className="text-slate-400" /> Solde actuel</span>
                <span className="tabular-nums">{pts(balance)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-slate-600">
                <span>Solde après achat</span>
                <strong className={`tabular-nums ${missing > 0 ? "text-rose-600" : "text-slate-900"}`}>{missing > 0 ? "—" : pts(balance - total)}</strong>
              </div>
              {missing > 0 && (
                <p className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                  <AlertCircle size={14} className="shrink-0" /> Solde insuffisant : il vous manque {pts(missing)}
                </p>
              )}
              {error && (
                <p role="alert" className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  <AlertCircle size={14} className="shrink-0" /> {error}
                </p>
              )}
              <button
                type="button"
                onClick={checkout}
                disabled={!canCheckout}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white outline-none transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === "pending" && <Loader2 size={16} className="animate-spin" />}
                Confirmer l'achat · {pts(total)}
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Génération du certificat PDF signé                                        */
/* -------------------------------------------------------------------------- */

async function generateCertificatePDF(order: PurchaseOrder, receipt: ReceiptData) {
  const [{ jsPDF }, QRCode] = await Promise.all([
    import("jspdf"),
    import("qrcode"),
  ]);

  const doc = new jsPDF({ format: "a4", orientation: "portrait", unit: "mm", compress: true });
  const W = 210;
  const H = 297;
  const cx = W / 2;
  const signature = receipt.signature || "N/A";
  const verification = new URL(
    `/api/store/receipts/${order.id}/verify`,
    window.location.origin
  );
  verification.searchParams.set("signature", signature);

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.rect(15, 15, W - 30, H - 30);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("KARTATI", cx, 55, { align: "center" });

  doc.setFontSize(24);
  doc.text("CERTIFICAT", cx, 91, { align: "center" });
  doc.setFontSize(11);
  doc.text("DE PAIEMENT", cx, 100, { align: "center" });

  doc.setLineWidth(0.3);
  doc.line(55, 112, W - 55, 112);

  doc.setFontSize(8);
  doc.text("IDENTIFIANT", cx, 130, { align: "center" });
  doc.setFont("courier", "normal");
  doc.setFontSize(12);
  doc.text(order.id, cx, 139, { align: "center", maxWidth: W - 50 });

  const qrSize = 58;
  const qrX = (W - qrSize) / 2;
  const qrY = 155;
  const qrDataUrl = await QRCode.toDataURL(verification.toString(), {
    margin: 2,
    width: 260,
    color: { dark: "#000000", light: "#FFFFFF" },
  });
  doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("SCANNER POUR VÉRIFIER", cx, qrY + qrSize + 10, { align: "center" });

  doc.setProperties({
    title: `Certificat de paiement — ${order.id}`,
    subject: "Certificat de paiement Kartati",
    author: "Kartati Campus",
    keywords: `certificat,paiement,kartati,${order.id}`,
    creator: "Kartati Campus Store",
  });

  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `certificat-kartati-${order.id}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}