"use client";

import { useState } from "react";
import { Product } from "@prisma/client";

interface StoreProductListProps {
  products: (Product & { seller: any })[];
  userBalance: number;
  userId: string;
}

export function StoreProductList({ products, userBalance, userId }: StoreProductListProps) {
  const [buying, setBuying] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleBuy = async (product: Product & { seller: any }) => {
    setBuying(product.id);
    setMessage(null);

    try {
      const res = await fetch("/api/store/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, userId }),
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

  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-zinc-500 dark:text-zinc-400 text-lg">No products available</p>
        <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-2">Check back later!</p>
      </div>
    );
  }

  return (
    <div>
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
        {products.map((product) => (
          <div
            key={product.id}
            className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden hover:shadow-lg transition-shadow"
          >
            <div className="aspect-square bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center">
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
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-zinc-900 dark:text-white mb-1">{product.name}</h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-2 line-clamp-2">{product.description || "No description"}</p>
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
    </div>
  );
}