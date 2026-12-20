import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";
import {
  assertSameOrigin,
  errorResponse,
} from "@/lib/api";
import { removeProjectMember } from "@/services/project";

type Context = {
  params: Promise<{
    projectId: string;
    userId: string;
  }>;
};

export async function DELETE(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { projectId, userId } = await context.params;
    const user = await requireAuth(request.headers);

    await removeProjectMember(projectId, userId, user);

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}