import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/game", label: "Play" },
  { to: "/leaderboard", label: "Leaderboard" },
  { to: "/statistics", label: "Statistics" },
] as const;

export function Navbar() {
  const { isAuthenticated, loading, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3"
      >
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
          <Zap size={20} className="text-primary" aria-hidden="true" />
          <span className="neon-text">TypeBurst</span>
        </Link>

        <ul className="ml-auto flex items-center gap-1 text-sm">
          {LINKS.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === "/"}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 transition-colors hover:text-foreground ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {!loading &&
          (isAuthenticated ? (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" asChild>
                <Link to="/profile">Profile</Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Sign out">
                <LogOut size={16} aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <Button size="sm" asChild>
              <Link to="/auth">Sign in</Link>
            </Button>
          ))}
      </nav>
    </header>
  );
}
