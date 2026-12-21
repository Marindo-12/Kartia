import { createHmac, timingSafeEqual } from "node:crypto";

export type StoreReceiptFacts = {
  orderId: string;
  buyerId: string;
  productId: string;
  quantity: number;
  total: number;
  commission: number;
  purchasedAt: Date;
};

function secret() {
  const value = process.env.CERTIFICATE_SIGNING_SECRET || process.env.NEXTAUTH_SECRET;
  if (!value) throw new Error("Receipt signing secret is not configured");
  return value;
}

function payload(receipt: StoreReceiptFacts) {
  return JSON.stringify({
    orderId: receipt.orderId,
    buyerId: receipt.buyerId,
    productId: receipt.productId,
    quantity: receipt.quantity,
    total: receipt.total,
    commission: receipt.commission,
    purchasedAt: receipt.purchasedAt.toISOString(),
  });
}

export function signStoreReceipt(receipt: StoreReceiptFacts) {
  return createHmac("sha256", secret()).update(payload(receipt)).digest("hex");
}

export function verifyStoreReceipt(receipt: StoreReceiptFacts, signature: string | null) {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = Buffer.from(signStoreReceipt(receipt), "hex");
  const supplied = Buffer.from(signature, "hex");
  return timingSafeEqual(expected, supplied);
}
