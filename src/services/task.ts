import { prisma } from "../lib/prisma";
import { ApiError } from "../lib/api";
import { requireProjectAccess } from "./project";

import type {
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilters,
} from "../validations/task";

type Actor = {
  id: string;
  role?: string;
};

const taskInclude = {
  assignee: {
    select: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  },

  createdBy: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },

  attachments: {
    select: {
      id: true,
      filename: true,
      mimeType: true,
      size: true,
      createdAt: true,
    },
  },
} as const;

const nextStatus = {
  TODO: "IN_PROGRESS",
  IN_PROGRESS: "DONE",
  DONE: null,
} as const;

async function validateAssignee(
  projectId: string,
  assigneeId: string,
) {
  const membership = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId: assigneeId,
      },
    },
  });

  if (!membership) {
    throw new ApiError(
      "Assignee must be a member of this project",
      400,
    );
  }
}

function toDatabaseDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export async function listTasks(
  projectId: string,
  actor: Actor,
  filters: TaskFilters,
) {
  await requireProjectAccess(projectId, actor);

  return prisma.task.findMany({
    where: {
      projectId,
      status: filters.status,
      assigneeId: filters.assigneeId,

      ...(filters.q
        ? {
            OR: [
              {
                title: {
                  contains: filters.q,
                  mode: "insensitive",
                },
              },
              {
                description: {
                  contains: filters.q,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    },

    include: taskInclude,

    orderBy: [
      { dueDate: "asc" },
      { createdAt: "desc" },
    ],
  });
}

export async function createTask(
  projectId: string,
  actor: Actor,
  input: CreateTaskInput,
) {
  await requireProjectAccess(projectId, actor);
  await validateAssignee(projectId, input.assigneeId);

  return prisma.task.create({
    data: {
      projectId,
      assigneeId: input.assigneeId,
      createdById: actor.id,
      title: input.title,
      description: input.description,
      dueDate: toDatabaseDate(input.dueDate),
      priority: input.priority,
      status: "TODO",
    },

    include: taskInclude,
  });
}

export async function getTask(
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
    include: taskInclude,
  });

  if (!task) {
    throw new ApiError("Task not found", 404);
  }

  return task;
}

export async function updateTask(
  projectId: string,
  taskId: string,
  actor: Actor,
  input: UpdateTaskInput,
) {
  const currentTask = await getTask(
    projectId,
    taskId,
    actor,
  );

  if (input.assigneeId) {
    await validateAssignee(projectId, input.assigneeId);
  }

  if (
    input.status &&
    input.status !== currentTask.status &&
    nextStatus[currentTask.status] !== input.status
  ) {
    throw new ApiError(
      "Invalid status transition",
      409,
    );
  }

  const { dueDate, ...data } = input;

  try {
    return await prisma.task.update({
      where: {
        id: taskId,
        projectId,
        ...(input.status
          ? { status: currentTask.status }
          : {}),
      },

      data: {
        ...data,
        ...(dueDate
          ? { dueDate: toDatabaseDate(dueDate) }
          : {}),
      },

      include: taskInclude,
    });
  } catch (error) {
    if (
      input.status &&
      error instanceof Error &&
      "code" in error &&
      error.code === "P2025"
    ) {
      throw new ApiError(
        "Task status changed. Refresh and try again.",
        409,
      );
    }

    throw error;
  }
}

export async function deleteTask(
  projectId: string,
  taskId: string,
  actor: Actor,
) {
  await getTask(projectId, taskId, actor);

  await prisma.task.delete({
    where: {
      id: taskId,
      projectId,
    },
  });
}