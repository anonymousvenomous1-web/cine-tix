import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

class SeatConflictError extends Error {
  conflictingSeats: string[];
  constructor(seats: string[]) {
    super(`Seats already booked: ${seats.join(", ")}`);
    this.conflictingSeats = seats;
  }
}

class NotFoundError extends Error {}

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const dateParam = searchParams.get("date");

    const where: Prisma.BookingWhereInput = {};

    if (userId) {
      where.user_id = userId;
    }

    if (dateParam) {
      const parsed = new Date(`${dateParam}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime())) {
        return errorResponse("Invalid date format. Use YYYY-MM-DD.", 400);
      }
      const nextDay = new Date(parsed);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);
      where.created_at = {
        gte: parsed,
        lt: nextDay,
      };
    }

    const bookings = await prisma.booking.findMany({
      where,
      orderBy: { created_at: "desc" },
      include: {
        showtime: {
          include: {
            movie: {
              select: {
                id: true,
                title: true,
                genre: true,
                duration_mins: true,
                rating: true,
                poster_url: true,
                ticket_price: true,
              },
            },
          },
        },
      },
    });

    const formatted = bookings.map((b) => ({
      ...b,
      total_amount: Number(b.total_amount ?? 0),
      qr_code: `CINETIX|${b.booking_code}|${b.showtime_id ?? ""}|${b.seats.join(",")}`,
      showtime: b.showtime
        ? {
            ...b.showtime,
            movie: {
              ...b.showtime.movie,
              ticket_price: Number(b.showtime.movie.ticket_price ?? 50000),
            },
          }
        : null,
    }));

    const activeBookings = formatted.filter((b) => b.status !== "CANCELLED");
    const totalRevenue = activeBookings.reduce(
      (s, b) => s + b.total_amount,
      0
    );
    const totalTickets = activeBookings.reduce((s, b) => s + b.seats.length, 0);

    const byPaymentMethod = activeBookings.reduce<Record<string, number>>(
      (acc, b) => {
        const key = (b.payment_method ?? "QRIS").toUpperCase();
        acc[key] = (acc[key] ?? 0) + b.total_amount;
        return acc;
      },
      {}
    );

    return jsonResponse({
      bookings: formatted,
      summary: {
        booking_count: formatted.length,
        total_tickets: totalTickets,
        total_revenue: Number(totalRevenue.toFixed(2)),
        by_payment_method: byPaymentMethod,
      },
    });
  } catch (error) {
    console.error("GET /api/bookings error:", error);
    return errorResponse("Failed to fetch bookings.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { user_id, showtime_id, seats, total_amount, payment_method, source } =
      body ?? {};

    if (!showtime_id || !Array.isArray(seats) || seats.length === 0) {
      return errorResponse(
        "showtime_id and a non-empty seats array are required.",
        400
      );
    }

    const normalizedSeats = Array.from(
      new Set(
        seats
          .map((s: unknown) => String(s).trim().toUpperCase())
          .filter(Boolean)
      )
    );

    if (normalizedSeats.length === 0) {
      return errorResponse("At least one valid seat code is required.", 400);
    }

    const method = payment_method
      ? String(payment_method).trim().toUpperCase()
      : "QRIS";
    const bookingSource = source
      ? String(source).trim().toUpperCase()
      : "WEB";

    const result = await prisma.$transaction(
      async (tx) => {
        const showtime = await tx.showtime.findUnique({
          where: { id: String(showtime_id) },
          include: { movie: true },
        });

        if (!showtime) {
          throw new NotFoundError("Showtime not found.");
        }

        const [existingOccupied, existingBookings] = await Promise.all([
          tx.occupied_seats.findMany({
            where: { showtime_id: showtime.id },
            select: { seat_code: true },
          }),
          tx.booking.findMany({
            where: {
              showtime_id: showtime.id,
              NOT: { status: "CANCELLED" },
            },
            select: { seats: true },
          }),
        ]);

        const occupied = new Set<string>();
        for (const row of existingOccupied) {
          occupied.add(row.seat_code.toUpperCase());
        }
        for (const b of existingBookings) {
          for (const seat of b.seats) {
            occupied.add(seat.toUpperCase());
          }
        }

        const conflicts = normalizedSeats.filter((s) => occupied.has(s));
        if (conflicts.length > 0) {
          throw new SeatConflictError(conflicts);
        }

        let bookingCode = `CTX-${crypto.randomInt(10000, 99999)}`;
        for (let attempt = 0; attempt < 5; attempt++) {
          const dup = await tx.booking.findUnique({
            where: { booking_code: bookingCode },
            select: { id: true },
          });
          if (!dup) break;
          bookingCode = `CTX-${crypto.randomInt(10000, 99999)}`;
        }

        const unitPrice = Number(showtime.movie.ticket_price ?? 50000);
        const computedTotal =
          total_amount != null
            ? Number(total_amount)
            : Number((unitPrice * normalizedSeats.length).toFixed(2));

        // Lock seats in occupied_seats table
        await tx.occupied_seats.createMany({
          data: normalizedSeats.map((seat_code) => ({
            showtime_id: showtime.id,
            seat_code,
          })),
        });

        const startTime = showtime.start_time;
        const booking = await tx.booking.create({
          data: {
            booking_code: bookingCode,
            user_id: user_id ? String(user_id) : null,
            showtime_id: showtime.id,
            movie_title: showtime.movie.title,
            poster_url: showtime.movie.poster_url,
            studio: showtime.studio_name ?? "Studio 1 - IMAX Laser",
            showtime_date: startTime.toISOString().slice(0, 10),
            showtime_time: startTime.toTimeString().slice(0, 5),
            seats: normalizedSeats,
            total_amount: computedTotal,
            status: "CONFIRMED",
            payment_method: method,
            source: bookingSource,
          },
        });

        const totalCapacity = showtime.total_seats ?? 60;
        const newOccupiedCount = occupied.size + normalizedSeats.length;
        await tx.showtime.update({
          where: { id: showtime.id },
          data: {
            occupied_seats_count: newOccupiedCount,
            available_seats: Math.max(0, totalCapacity - newOccupiedCount),
          },
        });

        return { booking, showtime };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );

    const qrCodeString = `CINETIX|${result.booking.booking_code}|${result.showtime.id}|${result.booking.seats.join(",")}`;

    return jsonResponse(
      {
        booking: {
          ...result.booking,
          total_amount: Number(result.booking.total_amount ?? 0),
          qr_code: qrCodeString,
        },
        qr_code: qrCodeString,
        receipt: {
          booking_code: result.booking.booking_code,
          movie_title: result.booking.movie_title,
          studio_name:
            result.booking.studio ??
            result.showtime.studio_name ??
            "Studio 1 - IMAX Laser",
          start_time: result.showtime.start_time,
          seats: result.booking.seats,
          ticket_count: result.booking.seats.length,
          total_amount: Number(result.booking.total_amount ?? 0),
          payment_method: result.booking.payment_method ?? method,
          payment_status: result.booking.status ?? "CONFIRMED",
          source: result.booking.source ?? bookingSource,
          issued_at: result.booking.created_at,
          qr_code: qrCodeString,
        },
      },
      201
    );
  } catch (error) {
    if (error instanceof SeatConflictError) {
      return errorResponse(error.message, 409, {
        conflicting_seats: error.conflictingSeats,
      });
    }
    if (error instanceof NotFoundError) {
      return errorResponse(error.message, 404);
    }
    console.error("POST /api/bookings error:", error);
    return errorResponse("Failed to complete booking transaction.", 500);
  }
}
