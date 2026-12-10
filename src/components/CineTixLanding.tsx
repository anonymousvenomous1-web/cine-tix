"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Clock,
  Cloud,
  Copy,
  Database,
  Download,
  Film,
  Layers,
  Loader2,
  Monitor,
  Play,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
} from "lucide-react";
import type { MovieDTO } from "@/types/cinema";
import { formatIDR } from "@/lib/format";
import { Navbar } from "./Navbar";
import { SeatMapModal } from "./SeatMapModal";

interface CineTixLandingProps {
  initialMovies: MovieDTO[];
  dbConnected: boolean;
}

const API_ENDPOINTS = [
  { method: "POST", path: "/api/auth/login", desc: "JWT auth (ADMIN, CASHIER, CUSTOMER)" },
  { method: "GET", path: "/api/movies", desc: "Catalog + live seat counts" },
  { method: "GET", path: "/api/showtimes?movieId=...", desc: "Schedules & studio capacity" },
  { method: "GET", path: "/api/seats?showtimeId=...", desc: "Occupied PAID seats array" },
  { method: "POST", path: "/api/bookings", desc: "Transactional booking + QR receipt" },
  { method: "GET", path: "/api/admin/analytics", desc: "7-day revenue & Cash vs QRIS" },
];

export function CineTixLanding({
  initialMovies,
  dbConnected,
}: CineTixLandingProps) {
  const [movies, setMovies] = useState<MovieDTO[]>(initialMovies);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [activeMovieForSeats, setActiveMovieForSeats] =
    useState<MovieDTO | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [downloadModal, setDownloadModal] = useState<
    "android" | "windows" | null
  >(null);

  const nowShowingMovies = movies.filter((m) => m.is_now_showing);
  const heroPool = nowShowingMovies.length > 0 ? nowShowingMovies : movies;
  const featured = heroPool[featuredIndex % Math.max(1, heroPool.length)] ?? null;

  const refreshMovies = async () => {
    try {
      const res = await fetch("/api/movies", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.movies)) {
        setMovies(data.movies);
      }
    } catch {
      // ignore transient refresh errors
    }
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setSeedMessage(
          data.details
            ? `${data.error} (${data.details})`
            : data.error || "Failed to seed database."
        );
      } else {
        setSeedMessage(data.message || "Database seeded successfully.");
        await refreshMovies();
      }
    } catch {
      setSeedMessage("Could not reach /api/seed.");
    } finally {
      setSeeding(false);
    }
  };

  const copyEndpoint = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path);
      setCopiedPath(path);
      setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white flex flex-col">
      <Navbar initialDbConnected={dbConnected} />

      {/* 1. CINEMATIC HERO SECTION */}
      <section className="relative min-h-[88vh] flex items-end pt-28 pb-16 sm:pb-24 overflow-hidden">
        {/* Background Banner */}
        <div className="absolute inset-0">
          {featured ? (
            <img
              src={featured.banner_url}
              alt={featured.title}
              className="h-full w-full object-cover object-center opacity-75 transition-opacity duration-700"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_top_right,_rgba(229,9,20,0.28),_#0B0B0F_65%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/70 to-[#0B0B0F]/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0F] via-[#0B0B0F]/75 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E50914]/40 bg-[#E50914]/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-red-300">
              <Sparkles className="h-3.5 w-3.5 text-[#E50914]" />
              {featured
                ? `Now Showing • ${featured.genre}`
                : "Cine-Tix Cloud Platform"}
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.05]">
              {featured ? featured.title : "Cinema Ticketing, Unified in Real Time."}
            </h1>

            <p className="text-base sm:text-lg text-[#A3A3A3] leading-relaxed max-w-xl">
              {featured
                ? featured.synopsis
                : "Connect Android mobile e-ticketing, Windows WPF Box Office POS terminals, and a Next.js 16 + PostgreSQL cloud backend with zero double-bookings."}
            </p>

            {featured && (
              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#A3A3A3]">
                <span className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 font-semibold text-white">
                  {featured.rating}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#E50914]" />
                  {featured.duration_mins} mins
                </span>
                <span className="flex items-center gap-1.5">
                  <Ticket className="h-4 w-4 text-[#E50914]" />
                  {featured.available_seats} seats available today
                </span>
                <span className="font-bold text-white">
                  {formatIDR(featured.ticket_price)}
                </span>
              </div>
            )}

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="/cinetix.apk"
                download="cinetix.apk"
                className="inline-flex items-center gap-2.5 rounded-xl bg-[#E50914] px-6 py-3.5 text-sm font-bold text-white shadow-[0_0_32px_rgba(229,9,20,0.45)] hover:bg-[#f6121d] hover:shadow-[0_0_40px_rgba(229,9,20,0.65)] transition-all"
              >
                <Smartphone className="h-4 w-4" />
                Get Android App (APK)
              </a>

              <button
                type="button"
                onClick={() => setDownloadModal("windows")}
                className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#14141A]/90 px-6 py-3.5 text-sm font-bold text-white hover:border-white/35 hover:bg-[#1C1C24] transition-all"
              >
                <Monitor className="h-4 w-4 text-[#E50914]" />
                Download Windows POS (.exe / .zip)
              </button>

              {featured && (
                <button
                  type="button"
                  onClick={() => setActiveMovieForSeats(featured)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm font-semibold text-[#A3A3A3] hover:text-white hover:bg-white/10 transition-all"
                >
                  <Play className="h-4 w-4 text-[#E50914]" />
                  Live Seats
                </button>
              )}
            </div>

            {/* Hero Switcher Pills */}
            {heroPool.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 pt-4">
                {heroPool.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setFeaturedIndex(idx)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      idx === featuredIndex
                        ? "bg-white text-[#0B0B0F]"
                        : "bg-white/10 text-[#A3A3A3] hover:bg-white/20 hover:text-white"
                    }`}
                  >
                    {m.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. LIVE "NOW SHOWING" GRID */}
      <section
        id="now-showing"
        className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#E50914]">
              Live PostgreSQL Inventory
            </span>
            <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Now Showing
            </h2>
            <p className="mt-1.5 text-sm text-[#A3A3A3]">
              Real-time showtimes and seat availability synchronized across Android and Box Office POS.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshMovies}
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#14141A] px-4 py-2 text-xs font-semibold text-[#A3A3A3] hover:border-white/25 hover:text-white transition-colors"
          >
            Refresh Availability
          </button>
        </div>

        {/* Empty / Unseeded DB Banner */}
        {movies.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#14141A] p-8 sm:p-12 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E50914]/15 text-[#E50914]">
              <Database className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-white">
              {dbConnected
                ? "No Movies Seeded Yet"
                : "Connect PostgreSQL & Initialize Seed Data"}
            </h3>
            <p className="mx-auto max-w-lg text-sm text-[#A3A3A3]">
              {dbConnected
                ? "Your PostgreSQL database is connected. Click below to initialize default Admin/Cashier accounts, 5 sample movies, showtimes, and 7-day analytics."
                : "Configure DATABASE_URL in .env, run npx prisma db push, and click Seed Database to populate live movies and showtimes."}
            </p>
            <div className="pt-2">
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedDatabase}
                className="inline-flex items-center gap-2 rounded-xl bg-[#E50914] px-6 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(229,9,20,0.4)] hover:bg-[#f6121d] disabled:opacity-50 transition-all"
              >
                {seeding && <Loader2 className="h-4 w-4 animate-spin" />}
                Initialize & Seed Database
              </button>
            </div>
            {seedMessage && (
              <p className="text-xs text-[#A3A3A3] pt-2">{seedMessage}</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {movies.map((movie) => {
              const occupancyPct =
                movie.total_seats > 0
                  ? Math.round(
                      ((movie.total_seats - movie.available_seats) /
                        movie.total_seats) *
                        100
                    )
                  : 0;

              return (
                <article
                  key={movie.id}
                  onClick={() => setActiveMovieForSeats(movie)}
                  className="group cursor-pointer rounded-2xl border border-white/10 bg-[#14141A] overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-[#E50914]/60 hover:shadow-[0_16px_48px_rgba(229,9,20,0.16)] flex flex-col"
                >
                  {/* Poster */}
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#0B0B0F]">
                    <img
                      src={movie.poster_url}
                      alt={movie.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#14141A] via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span
                        className={`rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          movie.is_now_showing
                            ? "bg-[#E50914] text-white"
                            : "bg-black/75 text-[#A3A3A3] border border-white/15"
                        }`}
                      >
                        {movie.is_now_showing ? "Now Showing" : "Coming Soon"}
                      </span>
                    </div>
                    <span className="absolute top-3 right-3 rounded-md bg-black/75 backdrop-blur-md border border-white/10 px-2 py-0.5 text-[11px] font-bold text-white">
                      {movie.rating}
                    </span>
                  </div>

                  {/* Metadata */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-white group-hover:text-[#E50914] transition-colors line-clamp-1">
                        {movie.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#A3A3A3]">
                        {movie.genre} • {movie.duration_mins} mins
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#A3A3A3]">
                          {movie.showtimes.length > 0
                            ? `${movie.available_seats} / ${movie.total_seats} seats open`
                            : "Schedule TBA"}
                        </span>
                        <span className="font-bold text-white">
                          {formatIDR(movie.ticket_price)}
                        </span>
                      </div>

                      {movie.total_seats > 0 && (
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#E50914] transition-all duration-500"
                            style={{ width: `${Math.max(8, 100 - occupancyPct)}%` }}
                          />
                        </div>
                      )}

                      <div className="pt-1 flex items-center justify-between text-xs font-semibold text-white/80 group-hover:text-white">
                        <span>Inspect Live Seat Map</span>
                        <ArrowUpRight className="h-4 w-4 text-[#E50914] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. ECOSYSTEM & DOWNLOAD HUB */}
      <section
        id="download-apps"
        className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/10"
      >
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#E50914]">
            Omnichannel Architecture
          </span>
          <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            Ecosystem & Download Hub
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#A3A3A3]">
            One shared PostgreSQL source of truth powering mobile self-service, walk-in box office terminals, and executive analytics.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card 1: Android Mobile */}
          <div className="rounded-2xl border border-white/10 bg-[#14141A] p-7 flex flex-col justify-between space-y-6 hover:border-white/20 transition-colors">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E50914]/15 text-[#E50914]">
                  <Smartphone className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-white/10 bg-[#0B0B0F] px-3 py-1 text-[11px] font-mono text-[#A3A3A3]">
                  Android (Java)
                </span>
              </div>
              <h3 className="text-xl font-bold text-white">
                Customer Mobile App
              </h3>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">
                Browse live showtimes, pick seats on an interactive studio grid, pay via QRIS, and present instant <code className="text-white/90 font-mono text-xs">CTX-XXXXX</code> QR e-tickets at the gate.
              </p>
              <ul className="space-y-2 text-xs text-[#A3A3A3]">
                <li className="flex items-center gap-2">
                  <QrCode className="h-3.5 w-3.5 text-[#E50914]" />
                  Instant digital QR pass generation
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#E50914]" />
                  JWT authenticated ticket history
                </li>
              </ul>
            </div>

            <a
              href="/cinetix.apk"
              download="cinetix.apk"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#E50914] px-4 py-3 text-sm font-bold text-white hover:bg-[#f6121d] transition-colors"
            >
              <Download className="h-4 w-4" />
              Get Android App (APK)
            </a>
          </div>

          {/* Card 2: Windows WPF POS */}
          <div className="rounded-2xl border border-white/10 bg-[#14141A] p-7 flex flex-col justify-between space-y-6 hover:border-white/20 transition-colors">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E50914]/15 text-[#E50914]">
                  <Monitor className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-white/10 bg-[#0B0B0F] px-3 py-1 text-[11px] font-mono text-[#A3A3A3]">
                  Windows WPF (C#)
                </span>
              </div>
              <h3 className="text-xl font-bold text-white">
                Box Office POS & Admin
              </h3>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">
                Built for high-speed counter ticketing with Cash & QRIS tender, daily cashier reconciliation statements, movie CRUD, and 7-day revenue charts.
              </p>
              <ul className="space-y-2 text-xs text-[#A3A3A3]">
                <li className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-[#E50914]" />
                  Role-locked Cashier & Admin workspaces
                </li>
                <li className="flex items-center gap-2">
                  <Ticket className="h-3.5 w-3.5 text-[#E50914]" />
                  Atomic seat locking shared with Android
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setDownloadModal("windows")}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0B0B0F] px-4 py-3 text-sm font-bold text-white hover:border-[#E50914] hover:bg-[#1C1C24] transition-all"
            >
              <Download className="h-4 w-4 text-[#E50914]" />
              Download Windows POS (.exe / .zip)
            </button>
          </div>

          {/* Card 3: Web Cloud + REST API */}
          <div
            id="system-architecture"
            className="rounded-2xl border border-white/10 bg-[#14141A] p-7 flex flex-col justify-between space-y-5 hover:border-white/20 transition-colors"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E50914]/15 text-[#E50914]">
                  <Cloud className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono text-emerald-400">
                  CORS REST API
                </span>
              </div>
              <h3 className="text-xl font-bold text-white">
                Web Cloud & PostgreSQL
              </h3>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">
                Next.js 16 App Router API with serializable Prisma transactions preventing concurrent seat double-bookings.
              </p>

              <div className="space-y-2 pt-1">
                {API_ENDPOINTS.map((ep) => (
                  <div
                    key={ep.path}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-[#0B0B0F] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            ep.method === "POST"
                              ? "bg-[#E50914]/20 text-red-300"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {ep.method}
                        </span>
                        <span className="text-xs font-mono text-white truncate">
                          {ep.path}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#A3A3A3] truncate mt-0.5">
                        {ep.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyEndpoint(ep.path)}
                      className="rounded p-1.5 text-[#A3A3A3] hover:bg-white/10 hover:text-white transition-colors shrink-0"
                      title="Copy endpoint path"
                    >
                      {copiedPath === ep.path ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. MINIMALIST FOOTER */}
      <footer className="mt-auto border-t border-white/10 bg-[#0B0B0F] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E50914]">
              <Film className="h-4 w-4 text-white" />
            </div>
            <div>
              <span className="text-sm font-bold text-white">Cine-Tix</span>
              <p className="text-xs text-[#A3A3A3]">
                © {new Date().getFullYear()} Cine-Tix Cinema Systems. All rights reserved.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              "Next.js 16",
              "TypeScript",
              "Tailwind CSS",
              "Prisma ORM",
              "PostgreSQL",
              "Vercel",
            ].map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-white/10 bg-[#14141A] px-3 py-1 text-[11px] font-medium text-[#A3A3A3]"
              >
                {tech}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-5 text-xs text-[#A3A3A3]">
            <a href="#now-showing" className="hover:text-white transition-colors">
              Now Showing
            </a>
            <a href="#download-apps" className="hover:text-white transition-colors">
              Downloads
            </a>
            <a
              href="/api/health"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              API Health
            </a>
          </div>
        </div>
      </footer>

      {/* Live Seat Inspector Modal */}
      <SeatMapModal
        movie={activeMovieForSeats}
        onClose={() => setActiveMovieForSeats(null)}
        onBooked={refreshMovies}
      />

      {/* App Download Release Modal */}
      {downloadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#14141A] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E50914]/15 text-[#E50914]">
                {downloadModal === "android" ? (
                  <Smartphone className="h-5 w-5" />
                ) : (
                  <Monitor className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">
                  {downloadModal === "android"
                    ? "Cine-Tix Android Client"
                    : "Cine-Tix Windows POS (WPF)"}
                </h3>
                <p className="text-xs text-[#A3A3A3]">
                  {downloadModal === "android"
                    ? "v1.0.0 • Android 9+ (Java / Retrofit)"
                    : "v1.0.0 • Windows 10/11 x64 (.NET 8 WPF)"}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#A3A3A3] leading-relaxed">
              {downloadModal === "android"
                ? "Configure your Android client base URL to point to this deployment's /api/ endpoints. Demo customer login: customer@cinetix.io / customer123."
                : "Configure your Windows WPF POS App.config API endpoint to this deployment's /api/ URL. Demo Cashier: cashier@cinetix.io / cashier123 • Admin: admin@cinetix.io / admin123."}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDownloadModal(null)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-[#A3A3A3] hover:text-white"
              >
                Close
              </button>
              {downloadModal === "android" ? (
                <a
                  href="/cinetix.apk"
                  download="cinetix.apk"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E50914] px-4 py-2 text-xs font-bold text-white hover:bg-[#f6121d]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download cinetix.apk
                </a>
              ) : (
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E50914] px-4 py-2 text-xs font-bold text-white hover:bg-[#f6121d]"
                >
                  <ExternalLinkIcon />
                  Open Release Page
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ExternalLinkIcon() {
  return <ArrowUpRight className="h-3.5 w-3.5" />;
}
