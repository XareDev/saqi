"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme, ThemeToggle } from "@/components/providers";
import { House, Crop, MapPin, FlaskConical, Wifi, LayoutDashboard, User, FileText } from "lucide-react";

const NAV: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/plots", label: "Zones", icon: LayoutDashboard },
  { href: "/research", label: "Crop Research", icon: Crop },
  { href: "/wokwi", label: "Field Node", icon: Wifi },
];

export default function Nav() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  return (
    <nav className="clay-elevated sticky top-0 z-50 border-b border-border/50">
      <div className="flex items-center justify-between px-6 py-3">
        <Link
          href="/"
          className="flex items-center gap-3 font-bold text-lg tracking-tight"
        >
          <div className="w-8 h-8 rounded-lg clay bg-primary flex items-center justify-center text-primary-foreground shadow-sm">
            <span className="text-sm">🌿</span>
          </div>
          <span>Saqi</span>
        </Link>

        <div className="flex items-center gap-2">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-4 py-2 rounded-clay text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground clay-pressed shadow-sm"
                    : "text-muted-foreground hover:bg-secondary/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <div className="hidden md:flex items-center gap-2">
            <Link
              href="/login"
              className={`flex items-center gap-2 px-4 py-2 rounded-clay text-sm font-medium transition-colors ${
                pathname === "/login"
                  ? "bg-primary text-primary-foreground clay-pressed shadow-sm"
                  : "text-muted-foreground hover:bg-secondary/50"
              }`}
            >
              <User className="w-4 h-4" />
              <span>Login</span>
            </Link>
            <Link
              href="/legal"
              className={`flex items-center gap-2 px-4 py-2 rounded-clay text-sm font-medium transition-colors ${
                pathname === "/legal"
                  ? "bg-primary text-primary-foreground clay-pressed shadow-sm"
                  : "text-muted-foreground hover:bg-secondary/50"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Legal</span>
            </Link>
          </div>

          <button
            onClick={toggleTheme}
            className="clay-btn p-2 w-9 h-9 flex items-center justify-center ml-2"
            aria-label="Toggle theme"
          >
            <span className="text-xs">🌙/☀️</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
