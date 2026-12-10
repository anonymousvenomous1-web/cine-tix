import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthUser, hashPassword } from "@/lib/auth";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(request: Request) {
  try {
    const authUser = await getAuthUser(request);
    if (!authUser) {
      return errorResponse("Authorization bearer token required.", 401);
    }
    if (authUser.role !== Role.ADMIN) {
      return errorResponse("Admin role required.", 403);
    }

    const users = await prisma.user.findMany({
      orderBy: { created_at: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        created_at: true,
        updated_at: true,
      },
    });

    return jsonResponse({ users });
  } catch (error) {
    console.error("GET /api/users error:", error);
    return errorResponse("Failed to fetch users.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const authUser = await getAuthUser(request);
    if (!authUser) {
      return errorResponse("Authorization bearer token required.", 401);
    }
    if (authUser.role !== Role.ADMIN) {
      return errorResponse("Admin role required.", 403);
    }

    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const roleInput =
      typeof body?.role === "string" ? body.role.trim().toUpperCase() : "CASHIER";

    if (!name || !email || !password) {
      return errorResponse("name, email, and password are required.", 400);
    }

    if (!["ADMIN", "CASHIER", "CUSTOMER"].includes(roleInput)) {
      return errorResponse("role must be ADMIN, CASHIER, or CUSTOMER.", 400);
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return errorResponse("A user with this email already exists.", 409);
    }

    const password_hash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password_hash,
        role: roleInput as Role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        created_at: true,
      },
    });

    return jsonResponse({ user }, 201);
  } catch (error) {
    console.error("POST /api/users error:", error);
    return errorResponse("Failed to create user.", 500);
  }
}
