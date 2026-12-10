import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { CineTixLanding } from "@/components/CineTixLanding";
import type { MovieDTO } from "@/types/cinema";

async function loadInitialCinemaData(): Promise<{
  movies: MovieDTO[];
  dbConnected: boolean;
}> {
  await connection();
  try {
    const movies = await prisma.movie.findMany({
      orderBy: [{ is_now_showing: "desc" }, { created_at: "desc" }],
      include: {
        showtimes: {
          orderBy: { start_time: "asc" },
          include: {
            occupied_seats: {
              select: { seat_code: true },
            },
          },
        },
      },
    });

    const formatted: MovieDTO[] = movies.map((movie) => {
      const showtimes = movie.showtimes.map((st) => {
        const total = st.total_seats ?? 60;
        const occupied = Math.max(
          st.occupied_seats_count ?? 0,
          st.occupied_seats.length
        );
        return {
          id: st.id,
          movie_id: st.movie_id,
          studio_name: st.studio_name ?? "Studio 1 - IMAX Laser",
          start_time: st.start_time.toISOString(),
          total_seats: total,
          occupied_seats_count: occupied,
          available_seats: Math.max(0, total - occupied),
        };
      });

      const totalSeats =
        showtimes.length > 0
          ? showtimes.reduce((s, st) => s + st.total_seats, 0)
          : (movie.total_seats ?? 0);
      const availableSeats =
        showtimes.length > 0
          ? showtimes.reduce((s, st) => s + st.available_seats, 0)
          : (movie.available_seats ?? 0);

      return {
        id: movie.id,
        title: movie.title,
        synopsis: movie.synopsis ?? "",
        genre: movie.genre ?? "Action / Drama",
        duration_mins: movie.duration_mins ?? 120,
        rating: movie.rating ?? "PG-13",
        poster_url: movie.poster_url ?? "/posters/dune-orbital.svg",
        banner_url: movie.banner_url ?? "/banners/dune-orbital-banner.svg",
        ticket_price: Number(movie.ticket_price ?? 50000),
        is_now_showing: movie.is_now_showing ?? true,
        available_seats: availableSeats,
        total_seats: totalSeats,
        showtimes,
      };
    });

    return { movies: formatted, dbConnected: true };
  } catch {
    return { movies: [], dbConnected: false };
  }
}

async function CineTixServerShell() {
  const { movies, dbConnected } = await loadInitialCinemaData();
  return <CineTixLanding initialMovies={movies} dbConnected={dbConnected} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
          <div className="flex items-center gap-3 text-sm text-[#A3A3A3]">
            <span className="h-3 w-3 rounded-full bg-[#E50914] animate-pulse" />
            Loading Cine-Tix Cloud...
          </div>
        </div>
      }
    >
      <CineTixServerShell />
    </Suspense>
  );
}
