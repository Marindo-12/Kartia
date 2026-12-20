import { describe, expect, it } from "vitest";
import { getStoreProductImageCandidates } from "@/lib/storeImages";

describe("getStoreProductImageCandidates", () => {
  it.each([
    ["School Notebook", "store_academic_notebook.png"],
    ["Pen Set", "store_precision_pens_set.png"],
    ["Machine Learning Certification", "store_machine_learning_certification.png"],
    ["Carte buvette code-barres", "store_carte_buvette_code_barres.png"],
    ["Single Session Absence Pass", "store_single_session_absence_pass.png"],
    ["Collier NFC", "store_nfc_pendant_necklace.png"],
    ["Bracelet NFC campus", "store_nfc_campus_wristband.png"],
    ["Bague NFC", "store_smart_nfc_ring.png"],
  ])("matches %s to its store image", (name, image) => {
    expect(getStoreProductImageCandidates({ name, images: [] })[0]).toBe(`/images/store/${image}`);
  });

  it("uses a stored image first and keeps the matching catalog image as fallback", () => {
    expect(
      getStoreProductImageCandidates({
        name: "School Notebook",
        images: ["old-image.png"],
      }),
    ).toEqual([
      "/images/store/old-image.png",
      "/images/store/store_academic_notebook.png",
      "/images/store/store_school_notebook.png",
    ]);
  });

  it("converts stored public image paths without duplicating their directory", () => {
    expect(
      getStoreProductImageCandidates({
        name: "Water Bottle",
        images: ["public/images/store/water-bottle.png"],
      })[0],
    ).toBe("/images/store/water-bottle.png");
  });
});
