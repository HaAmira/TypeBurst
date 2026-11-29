import { Navigate, Route, Routes } from "react-router-dom";

import { Navbar } from "@/components/common/Navbar";
import { AuthProvider } from "@/hooks/useAuth";
import Home from "@/pages/Home";
import Game from "@/pages/Game";
import Leaderboard from "@/pages/Leaderboard";
import Statistics from "@/pages/Statistics";
import Profile from "@/pages/Profile";
import Auth from "@/pages/Auth";
import AuthCallback from "@/pages/AuthCallback";

export default function App() {
  return (
    <AuthProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <div className="flex min-h-[100dvh] flex-col">
        <Navbar />
        <div id="main-content" className="flex min-h-0 flex-1 flex-col">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/game" element={<Game />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/statistics" element={<Statistics />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </AuthProvider>
  );
}
