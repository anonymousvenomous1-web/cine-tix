import { prisma } from "@/lib/prisma";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const movieId = searchParams.get("movieId");

    const showtimes = await prisma.showtime.findMany({
      where: movieId ? { movie_id: movieId } : undefined,
      orderBy: { start_time: "asc" },
      include: {
        movie: {
          select: {
            id: true,
            title: true,
            genre: true,
            duration_mins: true,
            rating: true,
            ticket_price: true,
            poster_url: true,
          },
        },
        bookings: {
          where: { payment_status: "PAID" },
          select: { seats: true },
        },
      },
    });

    const formatted = showtimes.map((st) => {
      const occupiedCount = st.bookings.reduce(
        (sum, b) => sum + b.seats.length,
        0
      );
      return {
        id: st.id,
        movie_id: st.movie_id,
        studio_name: st.studio_name,
        start_time: st.start_time,
        total_seats: st.total_seats,
        occupied_seats_count: occupiedCount,
        available_seats: Math.max(0, st.total_seats - occupiedCount),
        movie: st.movie,
      };
    });

    return jsonResponse({ showtimes: formatted });
  } catch (error) {
    console.error("GET /api/showtimes error:", error);
    return errorResponse("Failed to fetch showtimes.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { movie_id, studio_name, start_time, total_seats } = body ?? {};

    if (!movie_id || !studio_name || !start_time) {
      return errorResponse(
        "Missing required fields: movie_id, studio_name, start_time.",
        400
      );
    }

    const movie = await prisma.movie.findUnique({
      where: { id: String(movie_id) },
    });
    if (!movie) {
      return errorResponse("Referenced movie not found.", 404);
    }

    const parsedDate = new Date(start_time);
    if (Number.isNaN(parsedDate.getTime())) {
      return errorResponse("Invalid start_time ISO timestamp.", 400);
    }

    const showtime = await prisma.showtime.create({
      data: {
        movie_id: String(movie_id),
        studio_name: String(studio_name).trim(),
        start_time: parsedDate,
        total_seats: total_seats ? Number(total_seats) : 60,
      },
      include: {
        movie: {
          select: {
            id: true,
            title: true,
            ticket_price: true,
          },
        },
      },
    });

    return jsonResponse({ showtime }, 201);
  } catch (error) {
    console.error("POST /api/showtimes error:", error);
    return errorResponse("Failed to create showtime.", 500);
  }
}
