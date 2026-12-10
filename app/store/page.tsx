import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { StoreProductList } from "@/components/StoreProductList";
import { getUserBalance } from "@/lib/meritScore";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export default async function StorePage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as SessionUser).id;

  const [user, balanceData] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
    }),
    getUserBalance(userId),
  ]);

  if (!user) {
    redirect("/login");
  }

  const products = await prisma.product.findMany({
    where: {
      stock: { gt: 0 },
      moderationStatus: "APPROVED",
    },
    include: { seller: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Kartia Store</h1>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Spendable Points</p>
              <p className="text-lg font-bold text-green-600 dark:text-green-400">{balanceData.points} pts</p>
            </div>
            <nav className="flex items-center gap-3">
              <a href="/store/sell" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
                Sell
              </a>
              <a href="/store/orders" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
                My Orders
              </a>
              <a href="/dashboard" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
                Back to Dashboard
              </a>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <StoreProductList products={products} userBalance={balanceData.points} userId={user.id} />
      </main>
    </div>
  );
}