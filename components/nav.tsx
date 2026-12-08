"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/components/providers";
import { useState } from "react";
import {
  House,
  Crop,
  Wifi,
  LayoutDashboard,
  User,
  FileText,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";

const NAV: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/plots", label: "Zones", icon: LayoutDashboard },
  { href: "/research", label: "Crop Research", icon: Crop },
  { href: "/wokwi", label: "Field Node", icon: Wifi },
];

const SECONDARY: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { href: "/login", label: "Login", icon: User },
  { href: "/legal", label: "Legal", icon: FileText },
];

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-clay text-sm font-medium transition-colors ${
        active
          ? "bg-primary text-primary-foreground shadow-sm"
          : "text-muted-foreground hover:bg-secondary/50"
      }`}
    >
      <Icon className="w-4 h-4" />
      <span>{label}</span>
    </Link>
  );
}

export default function Nav() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const close = () => setMobileOpen(false);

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

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-2">
          {NAV.map((item) => (
            <NavLink
              key={item.href}
              {...item}
              active={pathname === item.href}
            />
          ))}
          <div className="w-px h-6 bg-border mx-1" />
          {SECONDARY.map((item) => (
            <NavLink
              key={item.href}
              {...item}
              active={pathname === item.href}
            />
          ))}
          <button
            onClick={toggleTheme}
            className="clay-btn p-2 w-9 h-9 flex items-center justify-center ml-2"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-warning" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Mobile: hamburger + theme */}
        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={toggleTheme}
            className="clay-btn p-2 w-9 h-9 flex items-center justify-center"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-warning" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="clay-btn p-2 w-9 h-9 flex items-center justify-center"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border/50 px-6 py-3 flex flex-col gap-1">
          {[...NAV, ...SECONDARY].map((item) => (
            <NavLink
              key={item.href}
              {...item}
              active={pathname === item.href}
              onClick={close}
            />
          ))}
        </div>
      )}
    </nav>
  );
}
