import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError } from "./auth-guard";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");

  const expectedOrigin = new URL(
    process.env.BETTER_AUTH_URL ?? request.url,
  ).origin;

  if (
    (origin && origin !== expectedOrigin) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    throw new ApiError("Invalid request origin", 403);
  }
}

export async function parseBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<T> {
  if (
    !request.headers
      .get("content-type")
      ?.includes("application/json")
  ) {
    throw new ApiError("Content-Type must be application/json", 415);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new ApiError("Invalid JSON body", 400);
  }

  const result = schema.safeParse(body);

  if (!result.success) {
    throw new ApiError(
      result.error.issues.map((issue) => issue.message).join(", "),
      400,
    );
  }

  return result.data;
}

export function errorResponse(error: unknown) {
  if (error instanceof ApiError || error instanceof AuthError) {
    return NextResponse.json(
      { message: error.message },
      { status: error.status },
    );
  }

  if (error instanceof Error && "code" in error) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { message: "Record already exists" },
        { status: 409 },
      );
    }

    if (error.code === "P2003") {
      return NextResponse.json(
        { message: "Record is referenced by another record" },
        { status: 409 },
      );
    }

    if (error.code === "P2025") {
      return NextResponse.json(
        { message: "Record not found" },
        { status: 404 },
      );
    }
  }

  console.error(error);

  return NextResponse.json(
    { message: "Internal server error" },
    { status: 500 },
  );
}