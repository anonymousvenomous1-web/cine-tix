import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const nowShowingParam = searchParams.get("nowShowing");

    const where =
      nowShowingParam === "true"
        ? { is_now_showing: true }
        : nowShowingParam === "false"
          ? { is_now_showing: false }
          : undefined;

    const movies = await prisma.movie.findMany({
      where,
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

    const formatted = movies.map((movie) => {
      const showtimes = movie.showtimes.map((st) => {
        const total = st.total_seats ?? 60;
        const occupiedCount = Math.max(
          st.occupied_seats_count ?? 0,
          st.occupied_seats.length
        );
        const available = Math.max(0, total - occupiedCount);
        return {
          id: st.id,
          movie_id: st.movie_id,
          studio_name: st.studio_name ?? "Studio 1 - IMAX Laser",
          start_time: st.start_time,
          total_seats: total,
          occupied_seats_count: occupiedCount,
          available_seats: available,
        };
      });

      const totalCapacity =
        showtimes.length > 0
          ? showtimes.reduce((a, s) => a + s.total_seats, 0)
          : (movie.total_seats ?? 0);
      const totalAvailable =
        showtimes.length > 0
          ? showtimes.reduce((a, s) => a + s.available_seats, 0)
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
        created_at: movie.created_at,
        available_seats: totalAvailable,
        total_seats: totalCapacity,
        showtimes,
      };
    });

    return jsonResponse({ movies: formatted });
  } catch (error) {
    console.error("GET /api/movies error:", error);
    return errorResponse("Failed to fetch movies.", 500);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const {
      title,
      synopsis,
      genre,
      duration_mins,
      rating,
      poster_url,
      banner_url,
      ticket_price,
      is_now_showing,
    } = body ?? {};

    const normalizedTitle = typeof title === "string" ? title.trim() : "";
    const normalizedPrice = Number(ticket_price);
    if (!normalizedTitle || ticket_price == null) {
      return errorResponse(
        "Missing required fields: title and ticket_price.",
        400
      );
    }
    if (!Number.isFinite(normalizedPrice) || normalizedPrice < 0) {
      return errorResponse("ticket_price must be a non-negative number.", 400);
    }

    const movie = await prisma.movie.create({
      data: {
        title: normalizedTitle,
        synopsis: synopsis ? String(synopsis).trim() : "",
        genre: genre ? String(genre).trim() : "Action / Drama",
        duration_mins: duration_mins ? Number(duration_mins) : 120,
        rating: rating ? String(rating).trim() : "PG-13",
        poster_url: poster_url
          ? String(poster_url).trim()
          : "/posters/dune-orbital.svg",
        banner_url: banner_url
          ? String(banner_url).trim()
          : "/banners/dune-orbital-banner.svg",
        ticket_price: Number(ticket_price),
        is_now_showing:
          typeof is_now_showing === "boolean" ? is_now_showing : true,
      },
    });

    return jsonResponse(
      {
        movie: {
          ...movie,
          ticket_price: Number(movie.ticket_price ?? 50000),
        },
      },
      201
    );
  } catch (error) {
    console.error("POST /api/movies error:", error);
    return errorResponse("Failed to create movie.", 500);
  }
}
