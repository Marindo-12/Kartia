import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Wallet } from "lucide-react";
import { StoreProductList } from "@/components/StoreProductList";
import { getUserBalance } from "@/lib/meritScore";
import { StudentShell, StudentPageHeading } from "@/components/student/StudentShell";
import { StudentStoreGrid, type StoreProduct } from "@/components/student/StudentStoreGrid";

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
    prisma.user.findUnique({ where: { id: userId } }),
    getUserBalance(userId),
  ]);

  if (!user) {
    redirect("/login");
  }

  const products = await prisma.product.findMany({
    where: {
      stock: { gt: 0 },
      ...(user.role === "STUDENT"
        ? {
            OR: [
              { moderationStatus: "APPROVED" },
              { moderationStatus: "PENDING", isStudentListing: true, sellerId: user.id },
            ],
          }
        : { moderationStatus: "APPROVED" }),
    },
    include: { seller: true },
    orderBy: { createdAt: "desc" },
  });

  if (user.role === "STUDENT") {
    // Données sérialisables uniquement (le composant client ne reçoit pas l'objet Prisma complet)
    const approvedProducts = products.filter((product) => product.moderationStatus === "APPROVED");
    const pendingOwnProducts = products.filter(
      (product) => product.moderationStatus === "PENDING" && product.sellerId === user.id,
    );
    const storeProducts: StoreProduct[] = [...approvedProducts, ...pendingOwnProducts].map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      stock: p.stock,
      category: p.category ?? null,
      images: p.images ?? [],
      description: (p as { description?: string | null }).description ?? null,
      sellerName: p.seller?.name ?? null,
      sellerId: p.sellerId,
      moderationStatus: p.moderationStatus,
    }));

    return (
      <StudentShell
        active="/store"
        name={user.name ?? "Étudiant"}
        email={user.email ?? ""}
        points={balanceData.points}
      >
        <StudentPageHeading
          eyebrow="Vie du campus"
          title="Boutique campus"
          description="Découvrez les produits et services proposés par les vendeurs autorisés du campus, et payez avec vos points."
          action={
            <div className="inline-flex items-center gap-3 rounded-xl border border-teal-100 bg-teal-50 px-4 py-2.5">
              <span className="grid size-9 place-items-center rounded-lg bg-white text-teal-700 shadow-sm">
                <Wallet size={18} />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-medium text-teal-800">Solde disponible</p>
                <p className="font-display text-lg font-bold tabular-nums text-teal-900">
                  {new Intl.NumberFormat("fr-FR").format(balanceData.points)} pts
                </p>
              </div>
            </div>
          }
        />
        <StudentStoreGrid products={storeProducts} balance={balanceData.points} userId={user.id} />
      </StudentShell>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Kartati Store</h1>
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
