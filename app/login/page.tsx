"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { User, Lock, Mail, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const demoUsers: Record<string, string> = {
    "demo@saqi.dz": "demo123",
    "farmer@saqi.dz": "agri2026",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    await new Promise((r) => setTimeout(r, 600)); // simulate network
    if (demoUsers[email] === password) {
      localStorage.setItem("saqi_user", JSON.stringify({ email, name: email.split("@")[0] }));
      router.push("/plots");
    } else {
      setError("Invalid email or password.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="clay-card w-full max-w-md p-8 border border-border">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-lg clay bg-primary flex items-center justify-center text-primary-foreground shadow-sm">
            <span className="text-sm">🌿</span>
          </div>
          <span className="text-xl font-bold">Saqi</span>
        </div>
        <h2 className="text-lg font-bold mb-2">Sign in</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Access your zones and field data. Demo accounts below.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-md bg-destructive/10 border border-destructive/30 text-destructive text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="demo@saqi.dz"
              className="clay-input w-full"
              disabled={loading}
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="clay-input w-full"
              disabled={loading}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="clay-btn primary w-full py-3 disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-border/50 text-sm text-center">
          <p className="text-muted-foreground mb-2">Demo accounts:</p>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>demo@saqi.dz / demo123</li>
            <li>farmer@saqi.dz / agri2026</li>
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            For the CS club hackathon — localStorage demo auth, not production security.
          </p>
          <Link href="/" className="clay-btn mt-4 w-full py-2.5 text-sm">
            <span style={{ display: "inline-block", width: 14, height: 14, borderRadius: "50%", background: "var(--primary)", opacity: 0.8 }} /> Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
