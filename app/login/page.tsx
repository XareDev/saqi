"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, Mail, AlertTriangle } from "lucide-react";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleContinue = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 400));
    router.push("/plots");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="clay-card w-full max-w-md p-8 border border-border">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-lg clay bg-warning flex items-center justify-center text-warning-foreground shadow-sm">
            <AlertTriangle size={20} />
          </div>
          <span className="text-xl font-bold">Saqi</span>
        </div>
        <h2 className="text-lg font-bold mb-2">Sign in</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Enter your email to access your zones and field data.
        </p>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              className="clay-input w-full"
              disabled={loading}
            />
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleContinue}
            className="clay-btn primary w-full py-3 disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Continue"}
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-border/50">
          <div className="flex items-start gap-3 mb-4">
            <ShieldCheck className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-sm">Demo authentication</p>
              <p className="text-xs text-muted-foreground">
                No password is stored. No session is persisted. This is a CS club
                hackathon demo — not production security. Your zones live in
                localStorage only and reset when you clear browser data.
              </p>
            </div>
          </div>
          <Link href="/" className="clay-btn w-full py-2.5 text-sm">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
