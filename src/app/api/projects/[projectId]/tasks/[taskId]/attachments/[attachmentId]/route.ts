import { connection, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";

import {
  assertSameOrigin,
  errorResponse,
} from "@/lib/api";

import {
  downloadAttachment,
  deleteAttachment,
} from "@/services/attachment";

type Context = {
  params: Promise<{
    projectId: string;
    taskId: string;
    attachmentId: string;
  }>;
};

export async function GET(request: Request, context: Context) {
  await connection();

  try {
    const {
      projectId,
      taskId,
      attachmentId,
    } = await context.params;

    const user = await requireAuth(request.headers);

    const attachment = await downloadAttachment(
      projectId,
      taskId,
      attachmentId,
      user,
    );

    const filename = attachment.filename.replace(
      /[^a-zA-Z0-9._-]/g,
      "_",
    );

    return new Response(
      new Uint8Array(attachment.fileData),
      {
        status: 200,
        headers: {
          "Content-Type": attachment.mimeType,
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Content-Length": String(attachment.size),
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const {
      projectId,
      taskId,
      attachmentId,
    } = await context.params;

    const user = await requireAuth(request.headers);

    await deleteAttachment(
      projectId,
      taskId,
      attachmentId,
      user,
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}