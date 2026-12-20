import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guard";

import {
  assertSameOrigin,
  errorResponse,
  parseBody,
} from "@/lib/api";

import { updateUserRoleSchema } from "@/validations/admin";

import {
  updateUserRole,
  deleteUser,
} from "@/services/admin";

type Context = {
  params: Promise<{
    userId: string;
  }>;
};

export async function PATCH(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { userId } = await context.params;
    const admin = await requireAdmin(request.headers);

    const input = await parseBody(
      request,
      updateUserRoleSchema,
    );

    const user = await updateUserRole(
      admin.id,
      userId,
      input,
    );

    return NextResponse.json({ user });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { userId } = await context.params;
    const admin = await requireAdmin(request.headers);

    const result = await deleteUser(
      admin.id,
      userId,
    );

    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}