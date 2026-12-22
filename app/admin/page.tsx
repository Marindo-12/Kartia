import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminStats } from "@/components/AdminStats";
import { UserTable } from "@/components/UserTable";
import { CardManagement } from "@/components/CardManagement";
import { ProductManagement } from "@/components/ProductManagement";
import { MerchantManagement } from "@/components/MerchantManagement";
import { ReplacementRequestsManagement } from "@/components/ReplacementRequestsManagement";
import { AuditLogsManagement } from "@/components/AuditLogsManagement";
import { TeamManagement } from "@/components/TeamManagement";
import { UserLevelConfigManagement } from "@/components/UserLevelConfigManagement";

export const dynamic = "force-dynamic";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export default async function AdminPage() {
  const session = await auth();

  if (!session?.user || (session.user as SessionUser).role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [users, cards, products, txCount, replacementRequests] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { cards: true, _count: { select: { txs: true } } },
    }),
    prisma.card.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      include: { seller: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.transaction.count(),
    prisma.cardReplacementRequest.findMany({
      include: {
        card: { include: { user: { select: { id: true, name: true, email: true } } } },
        requestedBy: { select: { id: true, name: true, email: true, role: true } },
        reviewedBy: { select: { id: true, name: true } },
        replacementCard: { select: { id: true, uid: true } },
      },
      orderBy: { createdAt: "desc" },
    }).then((requests) =>
      requests.map((r) => ({
        ...r,
        status: r.status as "PENDING" | "APPROVED" | "REJECTED",
        createdAt: r.createdAt.toISOString(),
      }))
    ),
  ]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Kartati Admin</h1>
          <div className="flex items-center gap-4">
            <Link href="/admin/disputes" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Disputes
            </Link>
            <Link href="/access" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Access Control
            </Link>
            <Link href="/dashboard" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Student View
            </Link>
            <Link href="/api/auth/signout" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Sign out
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <AdminStats users={users} cards={cards} products={products} txCount={txCount} />

        <div className="grid gap-6 mt-8 lg:grid-cols-2">
          <UserTable users={users} />
          <CardManagement cards={cards} users={users} />
        </div>

        <div className="mt-8">
          <ProductManagement products={products} users={users} />
        </div>

        <div className="mt-8">
          <ReplacementRequestsManagement requests={replacementRequests} />
        </div>

        <div className="mt-8">
          <AuditLogsManagement />
        </div>

        <div className="mt-8">
          <TeamManagement />
        </div>

        <div className="mt-8">
          <UserLevelConfigManagement />
        </div>

        <MerchantManagement />
      </main>
    </div>
  );
}
