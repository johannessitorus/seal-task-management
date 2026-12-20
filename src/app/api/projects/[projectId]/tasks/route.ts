import { connection, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";
import {
  ApiError,
  assertSameOrigin,
  errorResponse,
  parseBody,
} from "@/lib/api";

import {
  createTaskSchema,
  taskFilterSchema,
} from "@/validations/task";

import {
  createTask,
  listTasks,
} from "@/services/task";

type Context = {
  params: Promise<{ projectId: string }>;
};

export async function GET(request: Request, context: Context) {
  await connection();

  try {
    const { projectId } = await context.params;

    const user = await requireAuth(request.headers);

    const query = Object.fromEntries(
      new URL(request.url).searchParams,
    );

    const result = taskFilterSchema.safeParse(query);

    if (!result.success) {
      throw new ApiError(
        "Invalid task filter",
        400,
      );
    }

    const tasks = await listTasks(
      projectId,
      user,
      result.data,
    );

    return NextResponse.json({ tasks });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { projectId } = await context.params;
    const user = await requireAuth(request.headers);

    const input = await parseBody(
      request,
      createTaskSchema,
    );

    const task = await createTask(
      projectId,
      user,
      input,
    );

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}