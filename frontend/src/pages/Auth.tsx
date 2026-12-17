import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { fetchGoogleAuthUrl, register } from "@/services/authService";

type Tab = "login" | "register";

export default function Auth() {
  const navigate = useNavigate();
  const { login, isAuthenticated, refresh } = useAuth();
  const [tab, setTab] = useState<Tab>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isAuthenticated) navigate("/profile", { replace: true });
  }, [isAuthenticated, navigate]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (tab === "login") {
        await login(email, password);
        navigate("/profile");
      } else {
        const payload = await register(email, password, username);
        if (payload.session) {
          await refresh();
          navigate("/profile");
        } else {
          setNotice("Account created. Check your email to confirm your account before signing in.");
          setTab("login");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const url = await fetchGoogleAuthUrl();
      window.location.assign(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start Google sign-in.");
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="text-center font-display text-3xl font-bold">
        {tab === "login" ? "Welcome back" : "Create an account"}
      </h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        Sign in to save your games, track statistics and climb the leaderboard.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-surface-2/60 p-1">
        {(["login", "register"] as Tab[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setTab(value);
              setError(null);
              setNotice(null);
            }}
            aria-pressed={tab === value}
            className={`rounded-lg px-3 py-2 text-sm transition-colors ${
              tab === value ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            {value === "login" ? "Sign in" : "Register"}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="glass-panel mt-4 space-y-4 rounded-2xl p-6">
        {tab === "register" && (
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              minLength={3}
              maxLength={20}
              pattern="[A-Za-z0-9_]{3,20}"
              title="3-20 letters, numbers, or underscores"
              required
              autoComplete="username"
            />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={6}
            maxLength={72}
            required
            autoComplete={tab === "login" ? "current-password" : "new-password"}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {notice && <p className="text-sm text-primary">{notice}</p>}

        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Please wait…" : tab === "login" ? "Sign in" : "Create account"}
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-border/70" />
          <span className="mx-3 shrink-0 text-xs uppercase tracking-widest text-muted-foreground">
            or
          </span>
          <div className="flex-grow border-t border-border/70" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full gap-2"
          disabled={busy}
          onClick={handleGoogleAuth}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          {tab === "login" ? "Sign in with Google" : "Sign up with Google"}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        <Link to="/" className="underline">
          Back to home
        </Link>
      </p>
    </main>
  );
}
