"use client";

import { useState } from "react";
import { Product } from "@prisma/client";

interface StoreProductListProps {
  products: (Product & { seller: { id: string; name: string | null } | null })[];
  userBalance: number;
  userId: string;
}

const categoryColors: Record<string, string> = {
  BOOKS: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  CREATIONS: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  SERVICES: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  TICKETS: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  OTHER: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400",
};

export function StoreProductList({ products, userBalance, userId }: StoreProductListProps) {
  const [buying, setBuying] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [filter, setFilter] = useState<"all" | "official" | "student">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const handleBuy = async (product: Product & { seller: { id: string; name: string | null } | null }) => {
    setBuying(product.id);
    setMessage(null);

    try {
      const res = await fetch("/api/store/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ productId: product.id, quantity: 1 }] }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to purchase");
      }

      setMessage({ type: "success", text: `Purchased ${product.name} for ${product.price} pts!` });
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setBuying(null);
    }
  };

  const filteredProducts = products.filter((product) => {
    if (filter === "official" && product.isStudentListing) return false;
    if (filter === "student" && !product.isStudentListing) return false;
    if (categoryFilter !== "all" && product.category !== categoryFilter) return false;
    return true;
  });

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))] as string[];

  if (filteredProducts.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-zinc-500 dark:text-zinc-400 text-lg">No products available</p>
        <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-2">Check back later!</p>
      </div>
    );
  }

  return (
    <div>
      {/* Filters */}
      <div className="mb-6 flex flex-wrap gap-3">
        <div className="flex gap-2">
          {["all", "official", "student"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as "all" | "official" | "student")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filter === f
                  ? "bg-blue-600 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex gap-2 ml-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white text-sm"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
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

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredProducts.map((product) => (
          <div
            key={product.id}
            className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden hover:shadow-lg transition-shadow"
          >
            <div className="relative aspect-square bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center">
              {product.images && product.images.length > 0 ? (
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <svg
                  className="w-16 h-16 text-zinc-300 dark:text-zinc-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                  />
                </svg>
              )}
              {/* Badges */}
              <div className="absolute top-2 left-2 flex flex-col gap-1">
                {product.isStudentListing && (
                  <span className="px-2 py-1 bg-purple-600 text-white text-xs rounded-full">Student</span>
                )}
                {!product.isStudentListing && (
                  <span className="px-2 py-1 bg-blue-600 text-white text-xs rounded-full">Official</span>
                )}
                {product.category && (
                  <span className={`px-2 py-1 text-xs rounded-full ${categoryColors[product.category] || categoryColors.OTHER}`}>
                    {product.category}
                  </span>
                )}
              </div>
              {product.stock <= 5 && product.stock > 0 && (
                <span className="absolute top-2 right-2 px-2 py-1 bg-red-600 text-white text-xs rounded-full">
                  Only {product.stock} left
                </span>
              )}
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-zinc-900 dark:text-white mb-1 line-clamp-1">{product.name}</h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-2 line-clamp-2">{product.description || "No description"}</p>

              {/* Seller info for student listings */}
              {product.isStudentListing && product.seller && (
                <div className="flex items-center gap-2 mb-3 p-2 bg-zinc-50 dark:bg-zinc-700/50 rounded-lg">
                  <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white text-xs font-medium">
                    {(product.seller.name ?? "?").charAt(0)}
                  </div>
                  <span className="text-xs text-zinc-600 dark:text-zinc-400">Sold by {product.seller.name}</span>
                </div>
              )}

              <div className="flex items-center justify-between mb-3">
                <span className="text-lg font-bold text-green-600 dark:text-green-400">{product.price} pts</span>
                <span className="text-sm text-zinc-500 dark:text-zinc-400">Stock: {product.stock}</span>
              </div>
              <button
                onClick={() => handleBuy(product)}
                disabled={buying === product.id || userBalance < product.price || product.stock <= 0}
                className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                  userBalance < product.price || product.stock <= 0
                    ? "bg-zinc-200 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                {buying === product.id ? "Processing..." : userBalance < product.price ? "Insufficient points" : product.stock <= 0 ? "Out of stock" : "Buy"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && products.length > 0 && (
        <div className="text-center py-12">
          <p className="text-zinc-500 dark:text-zinc-400">No products match your filters</p>
        </div>
      )}
    </div>
  );
}
