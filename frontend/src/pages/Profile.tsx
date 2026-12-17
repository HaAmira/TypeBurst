import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { getSession } from "@/services/api";
import {
  fetchProfileSummary,
  getCachedProfileSummary,
  type ProfileSummary,
} from "@/services/authService";

export default function Profile() {
  const { isAuthenticated, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const cached = getCachedProfileSummary();
  const [profile, setProfile] = useState<ProfileSummary | null>(cached ?? null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!cached);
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
    fetchProfileSummary()
      .then((data) => {
        if (!cancelled) {
          loadedRef.current = true;
          setProfile(data);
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
        <h1 className="font-display text-3xl font-bold">Profile</h1>
        <p className="mt-3 text-muted-foreground">
          <Link to="/auth" className="text-primary underline">Sign in</Link> to see your personal
          bests.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Profile</h1>
      {loading && <p className="mt-4 text-muted-foreground">Loading…</p>}
      {error && <p className="mt-4 text-destructive">{error}</p>}

      {profile && (
        <>
          <div className="glass-panel mt-5 rounded-2xl p-6">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Username</p>
            <p className="font-display text-2xl font-bold">{profile.username}</p>
            <p className="mt-1 text-sm text-muted-foreground">{profile.email}</p>
          </div>

          <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Games", value: profile.gamesPlayed },
              { label: "Best score", value: profile.bestScore },
              { label: "Best WPM", value: Math.round(profile.bestWpm) },
              { label: "Best accuracy", value: `${Math.round(profile.bestAccuracy)}%` },
              { label: "Best streak", value: profile.bestStreak },
            ].map((item) => (
              <div key={item.label} className="glass-panel rounded-2xl p-4">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {item.label}
                </p>
                <p className="font-display text-2xl font-bold">{item.value}</p>
              </div>
            ))}
          </section>

          <div className="mt-6 flex gap-2">
            <Button asChild>
              <Link to="/game">Play again</Link>
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                await logout();
                navigate("/");
              }}
            >
              Sign out
            </Button>
          </div>
        </>
      )}
    </main>
  );
}
