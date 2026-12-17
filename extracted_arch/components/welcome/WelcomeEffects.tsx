"use client";

import { useWelcomeEffects } from "./useWelcomeEffects";

/** Seul composant client : il anime le HTML rendu par le serveur. */
export default function WelcomeEffects() {
  useWelcomeEffects();
  return null;
}
