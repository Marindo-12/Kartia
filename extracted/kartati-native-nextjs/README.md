# Kartati — migration native Next.js / React

Cette version n'utilise **aucun iframe**. Le contenu HTML est rendu dans l'arbre React via `html-react-parser`.
Le CSS original est conservé dans `app/welcome/welcome.css`. Les interactions sont isolées dans `lib/welcome-effects.ts`
et la scène Three.js est migrée dans `lib/nfc-showcase.ts`.

## Dépendances

```bash
npm install three@0.128.0 gsap html-react-parser
npm install -D @types/three
```

Three.js est fixé à `0.128.0` pour rester compatible avec les API utilisées par le HTML original
(`outputEncoding`, `sRGBEncoding`, `PMREMGenerator`, etc.).

## Installation

Copier les fichiers :
- `app/welcome/page.tsx`
- `app/welcome/welcome.css`
- `app/welcome/welcome-markup.ts`
- `lib/welcome-effects.ts`
- `lib/nfc-showcase.ts`

Ouvrir ensuite `/welcome`.

## À propos de la fidélité

- Le fragment HTML source est conservé (y compris les images WebP intégrées en base64).
- Le CSS original est repris, sans refaire la maquette.
- Le script original de la carte, des reflets, des particules et de la démo est déplacé dans `welcome-effects.ts`.
- Le script original des modèles 3D NFC est converti en module Three.js dans `nfc-showcase.ts`.
- GSAP/ScrollTrigger est ajouté pour les apparitions au scroll.

La scène Three.js nécessite un navigateur compatible WebGL. En cas de `prefers-reduced-motion`, le code original réduit déjà une partie des animations.
