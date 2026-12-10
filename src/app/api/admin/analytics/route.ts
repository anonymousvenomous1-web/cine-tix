import { prisma } from "@/lib/prisma";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET() {
  try {
    const paidBookings = await prisma.booking.findMany({
      where: { payment_status: "PAID" },
      select: {
        total_amount: true,
        seats: true,
        payment_method: true,
        source: true,
        created_at: true,
      },
    });

    const totalRevenue = paidBookings.reduce((s, b) => s + b.total_amount, 0);
    const totalTicketsSold = paidBookings.reduce(
      (s, b) => s + b.seats.length,
      0
    );

    const paymentBreakdown = {
      CASH: { count: 0, amount: 0 },
      QRIS: { count: 0, amount: 0 },
      OTHER: { count: 0, amount: 0 },
    };

    const sourceBreakdown: Record<string, { count: number; amount: number }> =
      {};

    for (const b of paidBookings) {
      const method = b.payment_method.toUpperCase();
      if (method === "CASH") {
        paymentBreakdown.CASH.count += 1;
        paymentBreakdown.CASH.amount += b.total_amount;
      } else if (method === "QRIS") {
        paymentBreakdown.QRIS.count += 1;
        paymentBreakdown.QRIS.amount += b.total_amount;
      } else {
        paymentBreakdown.OTHER.count += 1;
        paymentBreakdown.OTHER.amount += b.total_amount;
      }

      const src = b.source.toUpperCase();
      if (!sourceBreakdown[src]) {
        sourceBreakdown[src] = { count: 0, amount: 0 };
      }
      sourceBreakdown[src].count += 1;
      sourceBreakdown[src].amount += b.total_amount;
    }

    // Build 7-day daily revenue array (oldest -> today)
    const today = new Date();
    const dailyMap = new Map<
      string,
      { date: string; label: string; revenue: number; tickets: number }
    >();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const isoDate = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { weekday: "short" });
      dailyMap.set(isoDate, { date: isoDate, label, revenue: 0, tickets: 0 });
    }

    for (const b of paidBookings) {
      const isoDate = b.created_at.toISOString().slice(0, 10);
      const entry = dailyMap.get(isoDate);
      if (entry) {
        entry.revenue = Number((entry.revenue + b.total_amount).toFixed(2));
        entry.tickets += b.seats.length;
      }
    }

    return jsonResponse({
      total_revenue: Number(totalRevenue.toFixed(2)),
      total_tickets_sold: totalTicketsSold,
      total_bookings: paidBookings.length,
      payment_breakdown: {
        CASH: {
          count: paymentBreakdown.CASH.count,
          amount: Number(paymentBreakdown.CASH.amount.toFixed(2)),
        },
        QRIS: {
          count: paymentBreakdown.QRIS.count,
          amount: Number(paymentBreakdown.QRIS.amount.toFixed(2)),
        },
        OTHER: {
          count: paymentBreakdown.OTHER.count,
          amount: Number(paymentBreakdown.OTHER.amount.toFixed(2)),
        },
      },
      source_breakdown: sourceBreakdown,
      daily_revenue: Array.from(dailyMap.values()),
    });
  } catch (error) {
    console.error("GET /api/admin/analytics error:", error);
    return errorResponse("Failed to compute analytics.", 500);
  }
}
