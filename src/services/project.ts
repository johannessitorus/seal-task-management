import { prisma } from "../lib/prisma";
import { ApiError } from "../lib/api";
import type {
  CreateProjectInput,
  UpdateProjectInput,
} from "../validations/project";

type Actor = {
  id: string;
  role?: string;
};

const projectInclude = {
  owner: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  members: {
    select: {
      userId: true,
      joinedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  },
  _count: {
    select: {
      tasks: true,
    },
  },
} as const;

export async function requireProjectAccess(
  projectId: string,
  actor: Actor,
  ownerOnly = false,
) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      ownerId: true,
      members: {
        where: { userId: actor.id },
        select: { userId: true },
      },
    },
  });

  if (!project) {
    throw new ApiError("Project not found", 404);
  }

  const isAdmin = actor.role === "ADMIN";
  const isOwner = project.ownerId === actor.id;
  const isMember = project.members.length > 0;

  if (ownerOnly && !isAdmin && !isOwner) {
    throw new ApiError("Only the owner or admin can perform this action", 403);
  }

  if (!isAdmin && !isOwner && !isMember) {
    throw new ApiError("You do not have access to this project", 403);
  }

  return project;
}

export async function listProjects(actor: Actor) {
  return prisma.project.findMany({
    where:
      actor.role === "ADMIN"
        ? {}
        : {
            OR: [
              { ownerId: actor.id },
              { members: { some: { userId: actor.id } } },
            ],
          },
    include: projectInclude,
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function createProject(
  actor: Actor,
  input: CreateProjectInput,
) {
  return prisma.project.create({
    data: {
      name: input.name,
      description: input.description,

      owner: {
        connect: { id: actor.id },
      },

      members: {
        create: {
          user: {
            connect: { id: actor.id },
          },
        },
      },
    },
    include: projectInclude,
  });
}

export async function getProject(
  projectId: string,
  actor: Actor,
) {
  await requireProjectAccess(projectId, actor);

  return prisma.project.findUniqueOrThrow({
    where: { id: projectId },
    include: projectInclude,
  });
}

export async function updateProject(
  projectId: string,
  actor: Actor,
  input: UpdateProjectInput,
) {
  await requireProjectAccess(projectId, actor, true);

  return prisma.project.update({
    where: { id: projectId },
    data: input,
    include: projectInclude,
  });
}

export async function deleteProject(
  projectId: string,
  actor: Actor,
) {
  await requireProjectAccess(projectId, actor, true);

  await prisma.project.delete({
    where: { id: projectId },
  });
}

export async function addProjectMember(
  projectId: string,
  actor: Actor,
  email: string,
) {
  await requireProjectAccess(projectId, actor, true);

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  if (!user) {
    throw new ApiError("User not found", 404);
  }

  const existingMember = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId: user.id,
      },
    },
  });

  if (existingMember) {
    throw new ApiError("User is already a project member", 409);
  }

  return prisma.projectMember.create({
    data: {
      projectId,
      userId: user.id,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
}

export async function removeProjectMember(
  projectId: string,
  userId: string,
  actor: Actor,
) {
  const project = await requireProjectAccess(
    projectId,
    actor,
    true,
  );

  if (project.ownerId === userId) {
    throw new ApiError("The project owner cannot be removed", 409);
  }

  const membership = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId,
      },
    },
  });

  if (!membership) {
    throw new ApiError("Project member not found", 404);
  }

  const assignedTasks = await prisma.task.count({
    where: {
      projectId,
      assigneeId: userId,
    },
  });

  if (assignedTasks > 0) {
    throw new ApiError(
      "Reassign the member's tasks before removing them",
      409,
    );
  }

  await prisma.projectMember.delete({
    where: {
      projectId_userId: {
        projectId,
        userId,
      },
    },
  });
}