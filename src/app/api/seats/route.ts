import { prisma } from "@/lib/prisma";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const showtimeId = searchParams.get("showtimeId");

    if (!showtimeId) {
      return errorResponse("Query parameter showtimeId is required.", 400);
    }

    const showtime = await prisma.showtime.findUnique({
      where: { id: showtimeId },
      select: {
        id: true,
        movie_id: true,
        studio_name: true,
        start_time: true,
        total_seats: true,
      },
    });

    if (!showtime) {
      return errorResponse("Showtime not found.", 404);
    }

    const paidBookings = await prisma.booking.findMany({
      where: {
        showtime_id: showtimeId,
        payment_status: "PAID",
      },
      select: { seats: true },
    });

    const occupiedSet = new Set<string>();
    for (const booking of paidBookings) {
      for (const seat of booking.seats) {
        occupiedSet.add(seat.toUpperCase());
      }
    }

    const occupied_seats = Array.from(occupiedSet).sort();

    return jsonResponse({
      showtime_id: showtime.id,
      studio_name: showtime.studio_name,
      start_time: showtime.start_time,
      total_seats: showtime.total_seats,
      occupied_seats,
      available_count: Math.max(0, showtime.total_seats - occupied_seats.length),
    });
  } catch (error) {
    console.error("GET /api/seats error:", error);
    return errorResponse("Failed to fetch seat availability.", 500);
  }
}
