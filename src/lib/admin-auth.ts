import { getAuthUser } from "@/lib/auth";
import { errorResponse } from "@/lib/cors";

export async function requireAdmin(request: Request): Promise<Response | null> {
  const user = await getAuthUser(request);
  if (!user) {
	return errorResponse("Authorization bearer token required.", 401);
  }

  if (user.role !== "ADMIN") {
	return errorResponse("Admin role required.", 403);
  }

  return null;
}
