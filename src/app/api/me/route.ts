import { connection, NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth-guard";

export async function GET(request: Request) {
  await connection();

  try {
    const user = await requireAuth(request.headers);

    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.status },
      );
    }

    console.error(error);

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
