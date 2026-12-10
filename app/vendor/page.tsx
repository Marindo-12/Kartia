import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { VendorPayment } from "@/components/VendorPayment";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export default async function VendorPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user as SessionUser;
  const userRole = user.role;
  if (userRole !== "VENDOR" && userRole !== "TEACHER" && userRole !== "ADMIN") {
    redirect("/dashboard");
  }

  const actorId = user.id;
  const merchants = await prisma.merchantPartner.findMany({
    where: { isActive: true, ...(userRole === "VENDOR" ? { ownerId: actorId } : {}) },
    select: { id: true, name: true, commissionRate: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Vendor Terminal</h1>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Dashboard
            </Link>
            <Link href="/api/auth/signout" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Sign out
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <VendorPayment merchants={merchants} />
      </main>
    </div>
  );
}
