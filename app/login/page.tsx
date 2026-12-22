import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Connexion | Kartati" };

export default function LoginPage() {
  return (
    <Suspense fallback={<div aria-busy="true" className="min-h-dvh bg-white dark:bg-black" />}>
      <LoginForm />
    </Suspense>
  );
}