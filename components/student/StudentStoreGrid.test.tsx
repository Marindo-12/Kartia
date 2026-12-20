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
    };

    render(<StudentStoreGrid products={[product]} balance={100} />);

    expect(screen.getByText("Carnet A5 à lignes, 100 pages.")).toBeInTheDocument();
    expect(screen.getByText("Vendu par Librairie du campus")).toBeInTheDocument();
    expect(screen.getByText("8 disponibles")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "School Notebook" })).toHaveAttribute(
      "data-src",
      "/images/store/store_academic_notebook.png",
    );
  });
});
