import { useEffect, useState } from "react";

import {
  fetchLeaderboard,
  getCachedLeaderboard,
  type LeaderboardEntry,
} from "@/services/leaderboardService";

type Scope = "global" | "weekly";

export default function Leaderboard() {
  const [scope, setScope] = useState<Scope>("global");
  const initial = getCachedLeaderboard(scope);
  const [rows, setRows] = useState<LeaderboardEntry[]>(initial ?? []);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedLeaderboard(scope);
    if (cached) {
      setRows(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    fetchLeaderboard(scope)
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .catch((err: Error) => {
        if (!cancelled && !cached) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [scope]);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Leaderboard</h1>
      <p className="mt-1 text-sm text-muted-foreground">Highest scores across all players.</p>

      <div className="mt-5 inline-flex gap-1 rounded-xl bg-surface-2/60 p-1">
        {(["global", "weekly"] as Scope[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setScope(value)}
            aria-pressed={scope === value}
            className={`rounded-lg px-4 py-2 text-sm capitalize transition-colors ${
              scope === value ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      <div className="glass-panel mt-4 overflow-x-auto rounded-2xl">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Top TypeBurst scores</caption>
          <thead className="text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3">#</th>
              <th scope="col" className="px-4 py-3">Player</th>
              <th scope="col" className="px-4 py-3">Score</th>
              <th scope="col" className="px-4 py-3">WPM</th>
              <th scope="col" className="px-4 py-3">Accuracy</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td className="px-4 py-6 text-muted-foreground" colSpan={5}>Loading…</td>
              </tr>
            )}
            {error && !loading && (
              <tr>
                <td className="px-4 py-6 text-destructive" colSpan={5}>{error}</td>
              </tr>
            )}
            {!loading && !error && rows.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-muted-foreground" colSpan={5}>No games yet — be the first.</td>
              </tr>
            )}
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border/60">
                <td className="px-4 py-3 font-display">{index + 1}</td>
                <td className="px-4 py-3">{row.username}</td>
                <td className="px-4 py-3 font-display text-primary">{row.score}</td>
                <td className="px-4 py-3">{Math.round(Number(row.wpm))}</td>
                <td className="px-4 py-3">{Math.round(Number(row.accuracy))}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
