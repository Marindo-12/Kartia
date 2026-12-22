import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findFirst: vi.fn(),
  update: vi.fn(),
  deleteProduct: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findFirst: mocks.findFirst,
      update: mocks.update,
      delete: mocks.deleteProduct,
    },
  },
}));

import { DELETE, PATCH } from "./route";

const routeContext = { params: Promise.resolve({ id: "listing-1" }) };

describe("student product listing management API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({ user: { id: "seller-1" } });
  });

  it("updates only the seller's listing and sends edits back to moderation", async () => {
    const updatedProduct = {
      id: "listing-1",
      name: "Updated listing",
      moderationStatus: "PENDING",
    };
    mocks.findFirst.mockResolvedValue({ id: "listing-1" });
    mocks.update.mockResolvedValue(updatedProduct);
    const request = new Request("http://localhost/api/store/products/listing-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: " Updated listing ",
        description: "Description",
        price: 25,
        stock: 2,
        category: "BOOKS",
        images: ["data:image/png;base64,aGVsbG8="],
      }),
    });

    const response = await PATCH(request, routeContext);

    expect(response.status).toBe(200);
    expect(mocks.findFirst).toHaveBeenCalledWith({
      where: { id: "listing-1", sellerId: "seller-1", isStudentListing: true },
      select: { id: true },
    });
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: "Updated listing",
          moderationStatus: "PENDING",
          moderatedById: null,
          rejectionReason: null,
          images: ["data:image/png;base64,aGVsbG8="],
        }),
      }),
    );
    await expect(response.json()).resolves.toEqual({ product: updatedProduct });
  });

  it("does not update a listing that does not belong to the seller", async () => {
    mocks.findFirst.mockResolvedValue(null);
    const request = new Request("http://localhost/api/store/products/listing-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Updated listing",
        description: "Description",
        price: 25,
        stock: 2,
        category: "BOOKS",
        images: [],
      }),
    });

    const response = await PATCH(request, routeContext);

    expect(response.status).toBe(404);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("prevents deleting listings that have purchase history", async () => {
    mocks.findFirst.mockResolvedValue({ id: "listing-1", _count: { orders: 1 } });

    const response = await DELETE(
      new Request("http://localhost/api/store/products/listing-1", { method: "DELETE" }),
      routeContext,
    );

    expect(response.status).toBe(409);
    expect(mocks.deleteProduct).not.toHaveBeenCalled();
  });
});
