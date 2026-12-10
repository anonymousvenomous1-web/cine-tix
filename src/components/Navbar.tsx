"use client";

import { useEffect, useState } from "react";
import { Film, Menu, X } from "lucide-react";

interface NavbarProps {
  initialDbConnected: boolean;
}

export function Navbar({ initialDbConnected }: NavbarProps) {
  const [dbConnected, setDbConnected] = useState(initialDbConnected);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const checkHealth = async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setDbConnected(data.database === "connected");
        }
      } catch {
        // Keep current status on transient network failure
      }
    };

    const interval = setInterval(checkHealth, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const navLinks = [
    { label: "Now Showing", href: "#now-showing" },
    { label: "Download Apps", href: "#download-apps" },
    { label: "System Architecture", href: "#system-architecture" },
  ];

  return (
    <header className="fixed top-4 inset-x-0 z-50 px-4 sm:px-6 lg:px-8 pointer-events-none">
      <nav
        aria-label="Primary Navigation"
        className="pointer-events-auto mx-auto max-w-7xl rounded-2xl border border-white/10 bg-[#0B0B0F]/75 backdrop-blur-xl shadow-[0_16px_48px_rgba(0,0,0,0.65)]"
      >
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <a
            href="#"
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E50914] shadow-[0_0_20px_rgba(229,9,20,0.45)] transition-transform duration-200 group-hover:scale-105">
              <Film className="h-5 w-5 text-white" strokeWidth={2.2} />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-extrabold tracking-tight text-white leading-none">
                CINE<span className="text-[#E50914]">-TIX</span>
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#A3A3A3]">
                Cloud Cinema OS
              </span>
            </div>
          </a>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#A3A3A3] hover:text-white transition-colors duration-200"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Status Badge + Mobile Toggle */}
          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-2 rounded-full border border-white/10 bg-[#14141A]/90 px-3 py-1.5 text-xs font-medium"
              title={
                dbConnected
                  ? "API & PostgreSQL Connected"
                  : "API Online (Database Pending Setup)"
              }
            >
              <span className="relative flex h-2 w-2">
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                    dbConnected ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    dbConnected ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
              </span>
              <span className="text-white/90">
                {dbConnected ? "System Online" : "API Online"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden rounded-lg p-2 text-[#A3A3A3] hover:bg-white/5 hover:text-white transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-white/10 px-4 py-3 space-y-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-[#A3A3A3] hover:bg-white/5 hover:text-white transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}
