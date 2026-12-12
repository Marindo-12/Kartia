import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import WelcomePage from "@/app/WelcomePage";

export default async function HomePage() {
  const session = await auth();

  if (session?.user) {
    redirect("/dashboard");
  }

  return <WelcomePage />;
}