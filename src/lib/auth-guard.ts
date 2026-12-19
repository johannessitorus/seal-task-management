import { auth } from "./auth";

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export async function requireAuth(requestHeaders: Headers) {
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session) {
    throw new AuthError("Unauthorized", 401);
  }

  return session.user;
}

export async function requireAdmin(requestHeaders: Headers) {
  const user = await requireAuth(requestHeaders);

  if (user.role !== "ADMIN") {
    throw new AuthError("Forbidden", 403);
  }

  return user;
}