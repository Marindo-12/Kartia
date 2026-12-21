"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { getStoreProductImageCandidates } from "@/lib/storeImages";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Trash2,
  X,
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
};

type OrderItem = { productId: string; quantity: number };

const nf = new Intl.NumberFormat("fr-FR");
const pts = (n: number) => `${nf.format(n)} pts`;

/**
 * âš ï¸ POINT D'INTÃ‰GRATION : adaptez cette fonction Ã  votre API d'achat existante
 * (celle utilisÃ©e par StoreProductList). Elle doit lever une Error si l'achat Ã©choue.
 */
async function submitOrder(items: OrderItem[]) {
  const res = await fetch("/api/store/buy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? data?.message ?? "Lâ€™achat a Ã©chouÃ©. RÃ©essayez.");
  return data.orders as Array<{ id: string }>;

}

/** Ã‰chap ferme + blocage du scroll de la page pendant qu'un panneau est ouvert. */
function useOverlay(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);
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
    setNotice(`Â« ${product.name} Â» ajoutÃ© au panier`);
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
    router.refresh(); // met Ã  jour le solde et le stock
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
              placeholder="Rechercher un produitâ€¦"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition-shadow placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0" role="tablist" aria-label="CatÃ©gories">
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

        <div className="flex shrink-0 items-center gap-2">
          <a
            href="/store/sell"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white outline-none transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            Vendre un produit
          </a>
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
                    disabled={isOwnProduct || inCart >= product.stock}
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
          <p className="mt-3 text-sm font-medium text-slate-700">Aucun produit ne correspond Ã  votre recherche</p>
          <button type="button" onClick={() => { setQuery(""); setCategory("all"); }} className="mt-2 text-sm font-medium text-teal-700 hover:text-teal-900">
            RÃ©initialiser les filtres
          </button>
        </div>
      )}

      {/* Popup produit (centrÃ©) */}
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

      {/* Panier */}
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

      {/* Notification */}
      {notice && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {notice}
        </div>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Popup produit                                                             */
/* -------------------------------------------------------------------------- */

function QuantityStepper({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Diminuer la quantitÃ©" className="grid size-9 place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-30">
        <Minus size={15} />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Augmenter la quantitÃ©" className="grid size-9 place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-30">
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
  const maxAddable = Math.max(1, product.stock - inCart);

  async function buy() {
    setStatus("pending");
    setError(null);
    try {
      await onBuyNow(qty);
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lâ€™achat a Ã©chouÃ©.");
      setStatus("idle");
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
      <button type="button" aria-label="Fermer" onClick={onClose} className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" tabIndex={-1} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-title"
        tabIndex={-1}
        className="relative grid w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl outline-none md:grid-cols-2"
      >
        <button type="button" onClick={onClose} aria-label="Fermer" className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/90 text-slate-600 shadow-sm hover:bg-white hover:text-slate-900">
          <X size={18} />
        </button>

        <div className="bg-gradient-to-b from-slate-50 to-slate-100">
          <ProductImage product={product} className="aspect-square h-full min-h-64 w-full" />
        </div>

        <div className="flex flex-col p-6 sm:p-8">
          {status === "done" ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <CheckCircle2 size={48} className="text-emerald-600" />
              <h2 className="mt-4 font-display text-xl font-bold text-slate-900">Achat confirmÃ©</h2>
              <p className="mt-1 text-sm text-slate-500">{qty} Ã— {product.name} Â· {pts(total)}</p>
              <button type="button" onClick={onClose} className="mt-6 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
                Continuer mes achats
              </button>
            </div>
          ) : (
            <>
              {product.category && <p className="text-xs font-medium capitalize text-teal-700">{product.category.toLowerCase()}</p>}
              <h2 id="product-title" className="mt-1 pr-8 font-display text-2xl font-bold tracking-tight text-slate-900">{product.name}</h2>
              {product.sellerName && <p className="mt-1 text-sm text-slate-500">Vendu par {product.sellerName}</p>}
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                {product.description || "Aucune description fournie pour ce produit."}
              </p>

              <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">Prix unitaire</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">{pts(product.price)}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">DisponibilitÃ©</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">{product.stock} en stock</dd>
                </div>
              </dl>

              <div className="mt-auto pt-6">
                <div className="flex items-center justify-between">
                  <QuantityStepper value={qty} max={maxAddable} onChange={(n) => setQty(Math.max(1, Math.min(maxAddable, n)))} />
                  <p className="font-display text-2xl font-bold tabular-nums text-teal-700">{pts(total)}</p>
                </div>

                {!canAfford && (
                  <p className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                    <AlertCircle size={14} /> Solde insuffisant : il vous manque {pts(missing)}
                  </p>
                )}
                {error && (
                  <p role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    <AlertCircle size={14} /> {error}
                  </p>
                )}

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={buy}
                    disabled={product.sellerId === userId || !canAfford || status === "pending"}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white outline-none transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {status === "pending" ? <Loader2 size={16} className="animate-spin" /> : null}
                    {product.sellerId === userId ? "Votre annonce" : "Acheter maintenant"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdd(qty)}
                    disabled={product.sellerId === userId || inCart >= product.stock}
                    aria-label="Ajouter au panier"
                    title="Ajouter au panier"
                    className="grid size-12 place-items-center rounded-lg border border-slate-200 text-slate-700 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-40"
                  >
                    <ShoppingCart size={18} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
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
  useOverlay(open, onClose);

  const missing = total - balance;
  const canCheckout = lines.length > 0 && missing <= 0 && status !== "pending";

  async function checkout() {
    setStatus("pending");
    setError(null);
    try {
      await onCheckout();
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lâ€™achat a Ã©chouÃ©.");
      setStatus("idle");
    }
  }

  function close() {
    setStatus("idle");
    setError(null);
    onClose();
  }

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Fermer le panier"
        onClick={close}
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Mon panier"
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-200 motion-reduce:transition-none ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <h2 className="font-display text-lg font-bold text-slate-900">Mon panier</h2>
          <button type="button" onClick={close} aria-label="Fermer" className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </header>

        {status === "done" ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <CheckCircle2 size={52} className="text-emerald-600" />
            <h3 className="mt-4 font-display text-xl font-bold text-slate-900">Commande confirmÃ©e</h3>
            <p className="mt-1 text-sm text-slate-500">Vos points ont été débités. Votre reçu signé est disponible dans Mes achats.</p>
            <p className="mt-3 text-xs text-slate-500">Références : {orderIds.join(", ")}</p>
<a href="/store/orders" className="mt-6 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">Voir mes achats et reçus</a>
<button type="button" onClick={close} className="mt-3 text-sm font-medium text-slate-600 hover:text-slate-900">Retour à la boutique</button>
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
              <div className="flex justify-between text-slate-600"><span>Total</span><strong className="tabular-nums text-slate-900">{pts(total)}</strong></div>
              <div className="flex justify-between text-slate-600"><span>Solde actuel</span><span className="tabular-nums">{pts(balance)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-slate-600">
                <span>Solde aprÃ¨s achat</span>
                <strong className={`tabular-nums ${missing > 0 ? "text-rose-600" : "text-slate-900"}`}>{missing > 0 ? "â€”" : pts(balance - total)}</strong>
              </div>
              {missing > 0 && (
                <p className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                  <AlertCircle size={14} /> Solde insuffisant : il vous manque {pts(missing)}
                </p>
              )}
              {error && (
                <p role="alert" className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  <AlertCircle size={14} /> {error}
                </p>
              )}
              <button
                type="button"
                onClick={checkout}
                disabled={!canCheckout}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white outline-none transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === "pending" && <Loader2 size={16} className="animate-spin" />}
                Confirmer lâ€™achat Â· {pts(total)}
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
