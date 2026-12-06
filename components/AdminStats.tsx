interface AdminStatsProps {
  users: any[];
  cards: any[];
  products: any[];
  txCount: number;
}

export function AdminStats({ users, cards, products, txCount }: AdminStatsProps) {
  const students = users.filter(u => u.role === "STUDENT").length;
  const teachers = users.filter(u => u.role === "TEACHER").length;
  const activeCards = cards.filter(c => !c.blocked).length;

  const stats = [
    { label: "Students", value: students, color: "blue" },
    { label: "Teachers", value: teachers, color: "purple" },
    { label: "Active Cards", value: activeCards, color: "green" },
    { label: "Products", value: products.length, color: "orange" },
    { label: "Total Transactions", value: txCount, color: "indigo" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{stat.label}</p>
          <p className={`text-3xl font-bold mt-2 text-${stat.color}-600 dark:text-${stat.color}-400`}>
            {stat.value.toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
}