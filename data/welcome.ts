export const navLinks = [
  { href: "#demo", label: "Démo" },
  { href: "#why", label: "Pourquoi" },
  { href: "#nfc", label: "NFC" },
] as const;

export const cardDesigns = [
  { key: "m", name: "Matte Black", color: "#171717", src: "/images/kartia-matte-black.jpeg", className: "im" },
  { key: "c", name: "Ceramic White", color: "#e9e6df", src: "/images/kartia-ceramic-white.jpeg", className: "ic" },
  { key: "s", name: "Sky Blue", color: "#78c9f5", src: "/images/kartia-sky-blue.jpeg", className: "is" },
  { key: "a", name: "Acid Lime", color: "#c7ef45", src: "/images/kartia-acid-lime.jpeg", className: "ia" },
] as const;

export const callouts = [
  { side: "l2", face: "0", y: "20%", label: "Photo holographique" },
  { side: "l2", face: "0", y: "60%", label: "Puce NFC : bus, buvette, store" },
  { side: "r2", face: "0", y: "30%", label: "QR code de secours" },
  { side: "r2", face: "1", y: "60%", label: "Solde de points en direct" },
] as const;

export const benefits = [
  { number: "01", title: "Étudiants", body: "Chaque effort est visible et récompensé. Les points paient de vrais services sur le campus." },
  { number: "02", title: "Écoles", body: "Moins de retards, un seul système pour la présence, la buvette, le bus et le store." },
  { number: "03", title: "Entreprises", body: "Des défis avec prix selon le classement et un vivier de talents vérifiés, avec consentement." },
] as const;

export const nfcFinishes = [
  { key: "o", label: "Original", background: "linear-gradient(90deg,#fff 50%,#111 50%)" },
  { key: "n", label: "Noir", background: "#0b0b0b" },
  { key: "a", label: "Argent", background: "#bdbdbd" },
  { key: "w", label: "Blanc", background: "#f6f6f6" },
  { key: "g", label: "Graphite", background: "#3d3d3d" },
] as const;
