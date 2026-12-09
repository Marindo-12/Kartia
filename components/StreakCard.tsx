interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  streakType: string;
}

export function StreakCard({ streak }: { streak: StreakData | null }) {
  if (!streak) return null;

  const isActive = streak.lastActivityDate
    ? new Date(streak.lastActivityDate) >= new Date(Date.now() - 24 * 60 * 60 * 1000)
    : false;

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
          <span className="text-2xl">🔥</span>
          {streak.streakType} Streak
        </h3>
        <span className={`px-2 py-1 rounded-full text-xs ${isActive ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300"}`}>
          {isActive ? "Active today" : "Inactive"}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="text-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-xl">
          <p className="text-4xl font-bold text-orange-600 dark:text-orange-400">{streak.currentStreak}</p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Current Streak</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">days</p>
        </div>
        <div className="text-center p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl">
          <p className="text-4xl font-bold text-amber-600 dark:text-amber-400">{streak.longestStreak}</p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Longest Streak</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">days</p>
        </div>
        <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
          <p className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-2">
            {streak.lastActivityDate ? new Date(streak.lastActivityDate).toLocaleDateString() : "Never"}
          </p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Last Activity</p>
        </div>
        <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
          <p className="text-lg font-bold text-purple-600 dark:text-purple-400 mt-2">{streak.streakType}</p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Streak Type</p>
        </div>
      </div>

      {streak.currentStreak > 0 && (
        <div className="mt-4 p-3 bg-zinc-50 dark:bg-zinc-700/50 rounded-lg">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Keep it up! {streak.currentStreak === 1 ? "1 day" : `${streak.currentStreak} days`} strong! 💪
          </p>
        </div>
      )}
    </div>
  );
}