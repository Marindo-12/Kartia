type ProductImages = {
  name: string;
  images: readonly string[];
};

const storeImageCatalog = [
  {
    file: "store_academic_notebook.png",
    aliases: ["academic_notebook", "school_notebook", "notebook", "cahier_scolaire", "cahier"],
  },
  {
    file: "store_precision_pens_set.png",
    aliases: ["precision_pens_set", "pens_set", "pen_set", "stylos"],
  },
  {
    file: "store_machine_learning_certification.png",
    aliases: ["machine_learning_certification", "certification_machine_learning", "formation_machine_learning"],
  },
  {
    file: "store_carte_buvette_code_barres.png",
    aliases: ["carte_buvette_code_barres", "carte_buvette", "carte_cafeteria", "cafeteria_card", "barcode_cafeteria_card"],
  },
  {
    file: "store_single_session_absence_pass.png",
    aliases: ["single_session_absence_pass", "absence_pass", "pass_absence", "justificatif_absence"],
  },
  {
    file: "store_nfc_pendant_necklace.png",
    aliases: ["nfc_pendant_necklace", "nfc_necklace", "pendentif_nfc", "collier_nfc"],
  },
  {
    file: "store_nfc_campus_wristband.png",
    aliases: ["nfc_campus_wristband", "campus_wristband", "bracelet_nfc"],
  },
  {
    file: "store_smart_nfc_ring.png",
    aliases: ["smart_nfc_ring", "nfc_ring", "bague_nfc"],
  },
] as const;

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function imagePath(value: string) {
  const path = value.trim().replace(/\\/g, "/");
  if (/^(https?:|data:|blob:)/i.test(path) || path.startsWith("/")) return path;

  const publicPath = path.replace(/^\.\/+/, "").replace(/^public\//, "");
  return publicPath.startsWith("images/") ? `/${publicPath}` : `/images/store/${publicPath}`;
}

export function getStoreProductImageCandidates(product: ProductImages): string[] {
  const productSlug = slugify(product.name);
  const namedImage = storeImageCatalog.find(({ aliases }) =>
    aliases.some((alias) => productSlug.includes(alias)),
  );
  const exactImage = productSlug ? `/images/store/store_${productSlug}.png` : null;

  return Array.from(new Set([
    ...product.images.map(imagePath).filter(Boolean),
    ...(namedImage ? [`/images/store/${namedImage.file}`] : []),
    ...(exactImage ? [exactImage] : []),
  ]));
}
