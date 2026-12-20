import { prisma } from "../lib/prisma";
import { ApiError } from "../lib/api";
import { requireProjectAccess } from "./project";
import { readAttachment } from "../validations/attachment";

type Actor = {
  id: string;
  role?: string;
};

const attachmentSelect = {
  id: true,
  taskId: true,
  filename: true,
  mimeType: true,
  size: true,
  createdAt: true,
} as const;

async function requireTaskAccess(
  projectId: string,
  taskId: string,
  actor: Actor,
) {
  await requireProjectAccess(projectId, actor);

  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      projectId,
    },
    select: {
      id: true,
    },
  });

  if (!task) {
    throw new ApiError("Task not found", 404);
  }

  return task;
}

export async function listAttachments(
  projectId: string,
  taskId: string,
  actor: Actor,
) {
  await requireTaskAccess(projectId, taskId, actor);

  return prisma.attachment.findMany({
    where: {
      taskId,
    },
    select: attachmentSelect,
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function uploadAttachment(
  projectId: string,
  taskId: string,
  actor: Actor,
  request: Request,
) {
  await requireTaskAccess(projectId, taskId, actor);

  const file = await readAttachment(request);

  return prisma.attachment.create({
    data: {
      taskId,
      ...file,
    },
    select: attachmentSelect,
  });
}

export async function downloadAttachment(
  projectId: string,
  taskId: string,
  attachmentId: string,
  actor: Actor,
) {
  await requireTaskAccess(projectId, taskId, actor);

  const membership = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId: actor.id,
      },
    },
  });

  if (!membership) {
    throw new ApiError(
      "Only project members can download attachments",
      403,
    );
  }

  const attachment = await prisma.attachment.findFirst({
    where: {
      id: attachmentId,
      taskId,
    },
  });

  if (!attachment) {
    throw new ApiError("Attachment not found", 404);
  }

  return attachment;
}

export async function deleteAttachment(
  projectId: string,
  taskId: string,
  attachmentId: string,
  actor: Actor,
) {
  await requireTaskAccess(projectId, taskId, actor);

  await prisma.attachment.delete({
    where: {
      id: attachmentId,
      taskId,
    },
  });
}