import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import { setSession } from "@/services/api";
import { clearCache } from "@/services/cache";

export default function AuthCallback() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function completeOAuth() {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const queryParams = new URLSearchParams(window.location.search);

      const oauthError =
        hashParams.get("error_description") ??
        queryParams.get("error_description") ??
        hashParams.get("error") ??
        queryParams.get("error");

      if (oauthError) {
        if (active) setError(oauthError);
        return;
      }

      const accessToken = hashParams.get("access_token");
      if (!accessToken) {
        if (active) setError("Google sign-in did not return a valid session.");
        return;
      }

      const refreshToken = hashParams.get("refresh_token") ?? undefined;
      const rawExpiresAt = Number(hashParams.get("expires_at"));
      const rawExpiresIn = Number(hashParams.get("expires_in"));
      const expiresAt =
        Number.isFinite(rawExpiresAt) && rawExpiresAt > 0
          ? rawExpiresAt
          : Number.isFinite(rawExpiresIn) && rawExpiresIn > 0
            ? Math.floor(Date.now() / 1000) + rawExpiresIn
            : undefined;

      clearCache();
      setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_at: expiresAt,
      });

      const user = await refresh();
      if (!active) return;
      if (!user) {
        setError("Unable to verify your Google session. Please try again.");
        return;
      }
      navigate("/profile", { replace: true });
    }

    void completeOAuth();
    return () => {
      active = false;
    };
  }, [navigate, refresh]);

  return (
    <main className="mx-auto w-full max-w-md px-4 py-16 text-center">
      <h1 className="font-display text-2xl font-bold">Completing Google sign-in…</h1>
      {error ? (
        <div className="mt-4 space-y-3">
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
          <Link to="/auth" className="inline-block text-sm text-primary underline">
            Back to sign in
          </Link>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Please wait a moment.</p>
      )}
    </main>
  );
}
