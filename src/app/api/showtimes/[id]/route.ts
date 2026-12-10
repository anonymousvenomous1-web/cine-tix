import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function OPTIONS() {
  return optionsResponse();
}

export async function PUT(request: Request, context: RouteContext) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
	const { id } = await context.params;
	const body = await request.json();
	if (!body || typeof body !== "object" || Array.isArray(body)) {
	  return errorResponse("A showtime update object is required.", 400);
	}

	const existing = await prisma.showtime.findUnique({ where: { id } });
	if (!existing) {
	  return errorResponse("Showtime not found.", 404);
	}

	const data: {
	  movie_id?: string;
	  studio_name?: string;
	  start_time?: Date;
	  total_seats?: number;
	  available_seats?: number;
	} = {};

	if (body.movie_id !== undefined) {
	  const movieId = typeof body.movie_id === "string" ? body.movie_id.trim() : "";
	  if (!movieId || !(await prisma.movie.findUnique({ where: { id: movieId }, select: { id: true } }))) {
		return errorResponse("Referenced movie not found.", 404);
	  }
	  data.movie_id = movieId;
	}

	if (body.studio_name !== undefined) {
	  const studioName = typeof body.studio_name === "string" ? body.studio_name.trim() : "";
	  if (!studioName) return errorResponse("studio_name cannot be empty.", 400);
	  data.studio_name = studioName;
	}

	if (body.start_time !== undefined) {
	  const startTime = new Date(body.start_time);
	  if (Number.isNaN(startTime.getTime())) {
		return errorResponse("Invalid start_time ISO timestamp.", 400);
	  }
	  data.start_time = startTime;
	}

	if (body.total_seats !== undefined) {
	  const totalSeats = Number(body.total_seats);
	  const [occupiedRows, activeBookings] = await Promise.all([
		prisma.occupied_seats.findMany({ where: { showtime_id: id }, select: { seat_code: true } }),
		prisma.booking.findMany({ where: { showtime_id: id, NOT: { status: "CANCELLED" } }, select: { seats: true } }),
	  ]);
	  const occupiedCount = Math.max(
		existing.occupied_seats_count ?? 0,
		occupiedRows.length,
		activeBookings.reduce((count, booking) => count + booking.seats.length, 0),
	  );
	  if (!Number.isInteger(totalSeats) || totalSeats < 1 || totalSeats > 1000 || totalSeats < occupiedCount) {
		return errorResponse("total_seats must be from 1 to 1000 and no lower than occupied seats.", 400);
	  }
	  data.total_seats = totalSeats;
	  data.available_seats = Math.max(0, totalSeats - occupiedCount);
	}

	const showtime = await prisma.showtime.update({
	  where: { id },
	  data,
	  include: {
		movie: { select: { id: true, title: true, ticket_price: true } },
	  },
	});

	return jsonResponse({
	  showtime: {
		...showtime,
		ticket_price: Number(showtime.movie.ticket_price ?? 50000),
		movie: { ...showtime.movie, ticket_price: Number(showtime.movie.ticket_price ?? 50000) },
	  },
	});
  } catch (error) {
	console.error("PUT /api/showtimes/[id] error:", error);
	return errorResponse("Failed to update showtime.", 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
	const { id } = await context.params;
	const existing = await prisma.showtime.findUnique({ where: { id }, select: { id: true } });
	if (!existing) {
	  return errorResponse("Showtime not found.", 404);
	}

	await prisma.showtime.delete({ where: { id } });
	return jsonResponse({ deleted: true, id });
  } catch (error) {
	console.error("DELETE /api/showtimes/[id] error:", error);
	return errorResponse("Failed to delete showtime.", 500);
  }
}
