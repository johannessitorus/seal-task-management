import { connection, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";
import {
  assertSameOrigin,
  errorResponse,
  parseBody,
} from "@/lib/api";

import { updateTaskSchema } from "@/validations/task";

import {
  getTask,
  updateTask,
  deleteTask,
} from "@/services/task";

type Context = {
  params: Promise<{
    projectId: string;
    taskId: string;
  }>;
};

export async function GET(request: Request, context: Context) {
  await connection();

  try {
    const { projectId, taskId } = await context.params;

    const user = await requireAuth(request.headers);

    const task = await getTask(
      projectId,
      taskId,
      user,
    );

    return NextResponse.json({ task });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { projectId, taskId } = await context.params;

    const user = await requireAuth(request.headers);

    const input = await parseBody(
      request,
      updateTaskSchema,
    );

    const task = await updateTask(
      projectId,
      taskId,
      user,
      input,
    );

    return NextResponse.json({ task });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { projectId, taskId } = await context.params;

    const user = await requireAuth(request.headers);

    await deleteTask(
      projectId,
      taskId,
      user,
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}