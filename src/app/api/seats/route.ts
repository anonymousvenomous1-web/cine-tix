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

    const [occupiedRows, confirmedBookings] = await Promise.all([
      prisma.occupied_seats.findMany({
        where: { showtime_id: showtimeId },
        select: { seat_code: true },
      }),
      prisma.booking.findMany({
        where: {
          showtime_id: showtimeId,
          NOT: { status: "CANCELLED" },
        },
        select: { seats: true },
      }),
    ]);

    const occupiedSet = new Set<string>();
    for (const row of occupiedRows) {
      occupiedSet.add(row.seat_code.toUpperCase());
    }
    for (const booking of confirmedBookings) {
      for (const seat of booking.seats) {
        occupiedSet.add(seat.toUpperCase());
      }
    }

    const occupied_seats = Array.from(occupiedSet).sort();
    const totalSeats = showtime.total_seats ?? 60;

    return jsonResponse({
      showtime_id: showtime.id,
      studio_name: showtime.studio_name ?? "Studio 1 - IMAX Laser",
      start_time: showtime.start_time,
      total_seats: totalSeats,
      occupied_seats,
      available_count: Math.max(0, totalSeats - occupied_seats.length),
    });
  } catch (error) {
    console.error("GET /api/seats error:", error);
    return errorResponse("Failed to fetch seat availability.", 500);
  }
}
