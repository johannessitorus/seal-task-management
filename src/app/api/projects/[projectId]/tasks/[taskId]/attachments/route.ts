import { connection, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";

import {
  assertSameOrigin,
  errorResponse,
} from "@/lib/api";

import {
  listAttachments,
  uploadAttachment,
} from "@/services/attachment";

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

    const attachments = await listAttachments(
      projectId,
      taskId,
      user,
    );

    return NextResponse.json({ attachments });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { projectId, taskId } = await context.params;
    const user = await requireAuth(request.headers);

    const attachment = await uploadAttachment(
      projectId,
      taskId,
      user,
      request,
    );

    return NextResponse.json(
      { attachment },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}