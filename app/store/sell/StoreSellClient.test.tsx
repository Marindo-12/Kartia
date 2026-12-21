import { fireEvent, render, screen } from "@testing-library/react";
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
            category: "CREATIONS",
            price: 25,
            stock: 2,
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
    expect(refresh).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Voir dans la boutique" }));
    expect(close).toHaveBeenCalledOnce();
  });
});
