import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import { getSession } from "@/services/api";
import {
  fetchStatistics,
  getCachedStatistics,
  type Statistics as Stats,
} from "@/services/gameService";

export default function Statistics() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const cached = getCachedStatistics();
  const [stats, setStats] = useState<Stats | null>(cached ?? null);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    const hasToken = Boolean(getSession()?.access_token);
    if (!hasToken && !isAuthenticated) {
      loadedRef.current = false;
      if (!authLoading) setLoading(false);
      return;
    }
    if (loadedRef.current) return;
    let cancelled = false;
    fetchStatistics()
      .then((data) => {
        if (!cancelled) {
          loadedRef.current = true;
          setStats(data);
        }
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated]);

  if (!authLoading && !isAuthenticated) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold">Statistics</h1>
        <p className="mt-3 text-muted-foreground">
          <Link to="/auth" className="text-primary underline">Sign in</Link> to track your progress
          over time.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Your statistics</h1>

      {loading && <p className="mt-4 text-muted-foreground">Loading…</p>}
      {error && <p className="mt-4 text-destructive">{error}</p>}

      {stats && (
        <>
          <section className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Games", value: stats.games },
              { label: "Avg score", value: Math.round(stats.avgScore) },
              { label: "Avg WPM", value: Math.round(stats.avgWpm) },
              { label: "Avg accuracy", value: `${Math.round(stats.avgAccuracy)}%` },
              { label: "Best score", value: stats.bestScore },
              { label: "Best WPM", value: Math.round(stats.bestWpm) },
            ].map((item) => (
              <div key={item.label} className="glass-panel rounded-2xl p-4">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {item.label}
                </p>
                <p className="font-display text-2xl font-bold">{item.value}</p>
              </div>
            ))}
          </section>

          <h2 className="mt-8 font-display text-xl font-semibold">Recent games</h2>
          <div className="glass-panel mt-3 overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Recent TypeBurst games</caption>
              <thead className="text-xs uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3">Date</th>
                  <th scope="col" className="px-4 py-3">Mode</th>
                  <th scope="col" className="px-4 py-3">Score</th>
                  <th scope="col" className="px-4 py-3">WPM</th>
                  <th scope="col" className="px-4 py-3">Accuracy</th>
                </tr>
              </thead>
              <tbody>
                {stats.history.length === 0 && (
                  <tr>
                    <td className="px-4 py-6 text-muted-foreground" colSpan={5}>
                      No games recorded yet.
                    </td>
                  </tr>
                )}
                {stats.history.map((row) => (
                  <tr key={row.id} className="border-t border-border/60">
                    <td className="px-4 py-3">{new Date(row.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 capitalize">{row.game_mode}</td>
                    <td className="px-4 py-3 font-display text-primary">{row.score}</td>
                    <td className="px-4 py-3">{Math.round(Number(row.wpm))}</td>
                    <td className="px-4 py-3">{Math.round(Number(row.accuracy))}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
