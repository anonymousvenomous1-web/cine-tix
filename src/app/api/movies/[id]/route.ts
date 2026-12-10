import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const movie = await prisma.movie.findUnique({
      where: { id },
      include: {
        showtimes: {
          orderBy: { start_time: "asc" },
        },
      },
    });

    if (!movie) {
      return errorResponse("Movie not found.", 404);
    }

    return jsonResponse({ movie });
  } catch (error) {
    console.error("GET /api/movies/[id] error:", error);
    return errorResponse("Failed to fetch movie.", 500);
  }
}

export async function PUT(request: Request, context: RouteContext) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return errorResponse("A movie update object is required.", 400);
    }
    if (body.title !== undefined && (typeof body.title !== "string" || !body.title.trim())) {
      return errorResponse("title cannot be empty.", 400);
    }
    if (body.duration_mins !== undefined) {
      const duration = Number(body.duration_mins);
      if (!Number.isInteger(duration) || duration < 1 || duration > 600) {
        return errorResponse("duration_mins must be an integer from 1 to 600.", 400);
      }
    }
    if (body.ticket_price !== undefined) {
      const price = Number(body.ticket_price);
      if (!Number.isFinite(price) || price < 0) {
        return errorResponse("ticket_price must be a non-negative number.", 400);
      }
    }
    if (body.is_now_showing !== undefined && typeof body.is_now_showing !== "boolean") {
      return errorResponse("is_now_showing must be a boolean.", 400);
    }

    const existing = await prisma.movie.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Movie not found.", 404);
    }

    const movie = await prisma.movie.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: String(body.title).trim() }),
        ...(body.synopsis !== undefined && {
          synopsis: String(body.synopsis).trim(),
        }),
        ...(body.genre !== undefined && { genre: String(body.genre).trim() }),
        ...(body.duration_mins !== undefined && {
          duration_mins: Number(body.duration_mins),
        }),
        ...(body.rating !== undefined && { rating: String(body.rating).trim() }),
        ...(body.poster_url !== undefined && {
          poster_url: String(body.poster_url).trim(),
        }),
        ...(body.banner_url !== undefined && {
          banner_url: String(body.banner_url).trim(),
        }),
        ...(body.ticket_price !== undefined && {
          ticket_price: Number(body.ticket_price),
        }),
        ...(body.is_now_showing !== undefined && {
          is_now_showing: Boolean(body.is_now_showing),
        }),
      },
    });

    return jsonResponse({ movie });
  } catch (error) {
    console.error("PUT /api/movies/[id] error:", error);
    return errorResponse("Failed to update movie.", 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;

    const existing = await prisma.movie.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Movie not found.", 404);
    }

    await prisma.movie.delete({ where: { id } });
    return jsonResponse({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/movies/[id] error:", error);
    return errorResponse("Failed to delete movie.", 500);
  }
}
