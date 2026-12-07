import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import StoreSellClient from "./StoreSellClient";

export default async function StoreSellPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return <StoreSellClient />;
}