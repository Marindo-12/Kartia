import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StoreSellClient from "./StoreSellClient";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("StoreSellClient", () => {
  it("shows a newly submitted student listing as pending moderation", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          product: {
            id: "listing-1",
            name: "Carnet fait main",
            description: "Carnet relié à la main",
            category: "CREATIONS",
            price: 25,
            stock: 2,
            images: ["data:image/png;base64,aGVsbG8="],
            moderationStatus: "PENDING",
            rejectionReason: null,
            createdAt: new Date().toISOString(),
          },
        }),
      }),
    );

    const close = vi.fn();
    render(<StoreSellClient listings={[]} embedded onClose={close} />);
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Carnet fait main" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Carnet relié à la main" } });
    fireEvent.change(screen.getByLabelText("Prix (points)"), { target: { value: "25" } });
    fireEvent.click(screen.getByRole("button", { name: "Soumettre l’annonce" }));

    expect(await screen.findByText("Annonce enregistrée. Elle apparaîtra dans la boutique après validation par un administrateur.")).toBeInTheDocument();
    expect(screen.getByText("Carnet fait main")).toBeInTheDocument();
    expect(screen.getByText("En attente de validation")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Carnet fait main, image 1" })).toHaveAttribute(
      "src",
      "data:image/png;base64,aGVsbG8=",
    );
    expect(refresh).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Voir dans la boutique" }));
    expect(close).toHaveBeenCalledOnce();
  });

  it("loads the listing image and saves edits back to its owner route", async () => {
    const listing = {
      id: "listing-2",
      name: "Carnet original",
      description: "Description",
      category: "CREATIONS",
      price: 20,
      stock: 1,
      images: ["data:image/png;base64,aGVsbG8="],
      moderationStatus: "PENDING",
      rejectionReason: null,
      createdAt: new Date().toISOString(),
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        product: { ...listing, name: "Carnet modifié" },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<StoreSellClient listings={[listing]} />);

    expect(screen.getByRole("img", { name: "Carnet original, image 1" })).toHaveAttribute(
      "src",
      "data:image/png;base64,aGVsbG8=",
    );
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Carnet modifié" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer les modifications" }));

    expect(await screen.findByText("Carnet modifié")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/store/products/listing-2",
      expect.objectContaining({ method: "PATCH" }),
    );
  });

  it("deletes an owned listing after confirmation", async () => {
    const listing = {
      id: "listing-3",
      name: "Produit à supprimer",
      description: "Description",
      category: "OTHER",
      price: 10,
      stock: 1,
      images: [],
      moderationStatus: "PENDING",
      rejectionReason: null,
      createdAt: new Date().toISOString(),
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("confirm", vi.fn().mockReturnValue(true));

    render(<StoreSellClient listings={[listing]} />);
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));

    await waitFor(() => expect(screen.queryByText("Produit à supprimer")).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/store/products/listing-3",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
