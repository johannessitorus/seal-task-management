import { connection, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";
import {
  assertSameOrigin,
  errorResponse,
  parseBody,
} from "@/lib/api";
import { updateProjectSchema } from "@/validations/project";
import {
  getProject,
  updateProject,
  deleteProject,
} from "@/services/project";

type Context = {
  params: Promise<{ projectId: string }>;
};

export async function GET(request: Request, context: Context) {
  await connection();

  try {
    const { projectId } = await context.params;
    const user = await requireAuth(request.headers);
    const project = await getProject(projectId, user);

    return NextResponse.json({ project });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { projectId } = await context.params;
    const user = await requireAuth(request.headers);

    const input = await parseBody(request, updateProjectSchema);
    const project = await updateProject(projectId, user, input);

    return NextResponse.json({ project });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { projectId } = await context.params;
    const user = await requireAuth(request.headers);

    await deleteProject(projectId, user);

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}