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
        user: {
          select: { id: true, name: true, email: true },
        },
        cashier: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    const paidBookings = bookings.filter((b) => b.payment_status === "PAID");
    const totalRevenue = paidBookings.reduce((s, b) => s + b.total_amount, 0);
    const totalTickets = paidBookings.reduce((s, b) => s + b.seats.length, 0);

    const byPaymentMethod = paidBookings.reduce<Record<string, number>>(
      (acc, b) => {
        const key = b.payment_method.toUpperCase();
        acc[key] = (acc[key] ?? 0) + b.total_amount;
        return acc;
      },
      {}
    );

    return jsonResponse({
      bookings,
      summary: {
        booking_count: bookings.length,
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
    const {
      user_id,
      cashier_id,
      showtime_id,
      seats,
      total_amount,
      payment_method,
      source,
    } = body ?? {};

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

        const existingPaid = await tx.booking.findMany({
          where: {
            showtime_id: showtime.id,
            payment_status: "PAID",
          },
          select: { seats: true },
        });

        const occupied = new Set<string>();
        for (const b of existingPaid) {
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

        const computedTotal =
          total_amount != null
            ? Number(total_amount)
            : Number(
                (showtime.movie.ticket_price * normalizedSeats.length).toFixed(2)
              );

        const qrCodeString = `CINETIX|${bookingCode}|${showtime.id}|${normalizedSeats.join(",")}`;

        const booking = await tx.booking.create({
          data: {
            booking_code: bookingCode,
            user_id: user_id ? String(user_id) : null,
            cashier_id: cashier_id ? String(cashier_id) : null,
            showtime_id: showtime.id,
            seats: normalizedSeats,
            total_amount: computedTotal,
            payment_method: method,
            payment_status: "PAID",
            source: bookingSource,
            qr_code: qrCodeString,
          },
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
                    ticket_price: true,
                  },
                },
              },
            },
          },
        });

        return booking;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );

    return jsonResponse(
      {
        booking: result,
        qr_code: result.qr_code,
        receipt: {
          booking_code: result.booking_code,
          movie_title: result.showtime.movie.title,
          studio_name: result.showtime.studio_name,
          start_time: result.showtime.start_time,
          seats: result.seats,
          ticket_count: result.seats.length,
          total_amount: result.total_amount,
          payment_method: result.payment_method,
          payment_status: result.payment_status,
          source: result.source,
          issued_at: result.created_at,
          qr_code: result.qr_code,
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
