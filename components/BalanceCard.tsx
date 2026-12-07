interface LevelProgress {
  current: number;
  nextThreshold: number | null;
  progressPercent: number;
}

interface BalanceCardProps {
  balance: number;       // Spendable points
  meritScore: number;    // Reputation score
  level: "BRONZE" | "SILVER" | "GOLD";
  levelProgress: LevelProgress;
}

const levelColors = {
  BRONZE: "bg-amber-600 text-white",
  SILVER: "bg-zinc-400 text-white",
  GOLD: "bg-yellow-500 text-white",
};

const levelLabels = {
  BRONZE: "Bronze",
  SILVER: "Silver",
  GOLD: "Gold",
};

export function BalanceCard({ balance, meritScore, level, levelProgress }: BalanceCardProps) {
  const isPositive = balance >= 0;

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6 mb-6">
      {/* Points Balance */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Spendable Points</p>
            <p className={`text-4xl font-bold mt-1 ${isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
              {balance >= 0 ? "+" : ""}{balance.toLocaleString()} pts
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Status</p>
            <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
              isPositive
                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
            }`}>
              {isPositive ? "Positive" : "Negative"}
            </span>
          </div>
        </div>
      </div>

      {/* Merit Score & Level */}
      <div className="border-t border-zinc-200 dark:border-zinc-700 pt-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Level Badge */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-4">
              <div className={`px-4 py-2 rounded-xl ${levelColors[level]}`}>
                <span className="text-lg font-bold">{levelLabels[level]}</span>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Merit Level</p>
                <p className="text-2xl font-bold text-zinc-900 dark:text-white">
                  {meritScore.toLocaleString()} merit
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            {levelProgress.nextThreshold !== null && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  <span>{levelLabels[level]} ({levelProgress.current.toLocaleString()})</span>
                  <span>Next: {levelProgress.nextThreshold.toLocaleString()}</span>
                </div>
                <div className="h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      level === "GOLD" ? "bg-yellow-500" : levelColors[level].replace("text-white", "")
                    }`}
                    style={{ width: `${levelProgress.progressPercent}%` }}
                  />
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 text-right">
                  {levelProgress.progressPercent}% to next level
                </p>
              </div>
            )}

            {level === "GOLD" && (
              <p className="mt-4 text-sm text-green-600 dark:text-green-400">
                🎉 Maximum level reached!
              </p>
            )}
          </div>

          {/* Merit Score */}
          <div className="text-center md:col-span-1">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Merit Score</p>
            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-1">
              {meritScore.toLocaleString()}
            </p>
          </div>

          {/* Points vs Merit explanation */}
          <div className="text-center md:col-span-1">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Spendable</p>
            <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">
              {balance.toLocaleString()}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">pts</p>
          </div>
        </div>
      </div>
    </div>
  );
}