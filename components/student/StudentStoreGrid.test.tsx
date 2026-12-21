import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StudentStoreGrid, type StoreProduct } from "./StudentStoreGrid";

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <span role="img" aria-label={alt} data-src={src} />,
}));

describe("StudentStoreGrid", () => {
  it("shows product descriptions, seller, availability, and the matching image", () => {
    const product: StoreProduct = {
      id: "product-1",
      name: "School Notebook",
      price: 15,
      stock: 8,
      category: "BOOKS",
      images: [],
      description: "Carnet A5 à lignes, 100 pages.",
      sellerName: "Librairie du campus",
      sellerId: "seller-1",
      moderationStatus: "APPROVED",
    };

    render(<StudentStoreGrid products={[product]} balance={100} userId="student-1" />);

    expect(screen.getByText("Carnet A5 à lignes, 100 pages.")).toBeInTheDocument();
    expect(screen.getByText("Vendu par Librairie du campus")).toBeInTheDocument();
    expect(screen.getByText("8 disponibles")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "School Notebook" })).toHaveAttribute(
      "data-src",
      "/images/store/store_academic_notebook.png",
    );
  });

  it("shows the seller's pending listing last and prevents purchasing it", () => {
    const approvedProduct: StoreProduct = {
      id: "product-1",
      name: "School Notebook",
      price: 15,
      stock: 8,
      category: "BOOKS",
      images: [],
      description: "Carnet A5 à lignes, 100 pages.",
      sellerName: "Librairie du campus",
      sellerId: "seller-1",
      moderationStatus: "APPROVED",
    };
    const pendingProduct: StoreProduct = {
      id: "product-2",
      name: "Carnet fait main",
      price: 25,
      stock: 2,
      category: "CREATIONS",
      images: [],
      description: "Carnet relié à la main.",
      sellerName: "Étudiant",
      sellerId: "student-1",
      moderationStatus: "PENDING",
    };

    render(
      <StudentStoreGrid
        products={[approvedProduct, pendingProduct]}
        balance={100}
        userId="student-1"
      />,
    );

    const cards = screen.getAllByRole("listitem");
    expect(cards[1]).toHaveTextContent("Carnet fait main");
    expect(screen.getByText("En attente de validation")).toBeInTheDocument();
    expect(
      screen.getByText("Visible uniquement par vous jusqu’à son approbation."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ajouter Carnet fait main au panier" }),
    ).toBeDisabled();
    expect(screen.getByRole("link", { name: "Mes annonces" })).toHaveAttribute(
      "href",
      "/store/sell",
    );
  });
});
