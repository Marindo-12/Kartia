import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CertificateList } from "@/components/CertificateList";
import { CertificateUpload } from "@/components/CertificateUpload";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export default async function CertificatesPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user as SessionUser;
  const userRole = user.role;
  const userId = user.id;

  const isAdmin = userRole === "ADMIN" || userRole === "TEACHER";

  const certificates = await prisma.certificate.findMany({
    where: isAdmin ? {} : { userId },
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });

  const users = await prisma.user.findMany({
    where: { role: "STUDENT" },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Certificates</h1>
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
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <CertificateList certificates={certificates} isAdmin={isAdmin} />
          </div>
          <div>
            <CertificateUpload users={users} isAdmin={isAdmin} currentUserId={userId} />
          </div>
        </div>
      </main>
    </div>
  );
}