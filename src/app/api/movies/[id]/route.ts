import { prisma } from "@/lib/prisma";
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
  try {
    const { id } = await context.params;
    const body = await request.json();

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

export async function DELETE(_request: Request, context: RouteContext) {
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
