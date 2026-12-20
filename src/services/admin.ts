import { prisma } from "../lib/prisma";
import { ApiError } from "../lib/api";

import type { Prisma } from "../generated/prisma/client";
import type { UpdateUserRoleInput } from "../validations/admin";

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

async function adminTransaction<T>(
  actorId: string,
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const actor = await tx.user.findUnique({
          where: { id: actorId },
          select: { role: true },
        });

        if (actor?.role !== "ADMIN") {
          throw new ApiError("Forbidden", 403);
        }

        return operation(tx);
      },
      {
        isolationLevel: "Serializable",
      },
    );
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "P2034"
    ) {
      throw new ApiError(
        "Concurrent modification detected. Please try again.",
        409,
      );
    }

    throw error;
  }
}

export async function updateUserRole(
  actorId: string,
  userId: string,
  input: UpdateUserRoleInput,
) {
  if (actorId === userId) {
    throw new ApiError(
      "You cannot change your own role",
      409,
    );
  }

  return adminTransaction(actorId, async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: userId },
    });

    if (!target) {
      throw new ApiError("User not found", 404);
    }

    if (target.role === input.role) {
      return tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: userSelect,
      });
    }

    if (
      target.role === "ADMIN" &&
      input.role === "MEMBER"
    ) {
      const adminCount = await tx.user.count({
        where: { role: "ADMIN" },
      });

      if (adminCount <= 1) {
        throw new ApiError(
          "The last admin cannot be demoted",
          409,
        );
      }
    }

    const user = await tx.user.update({
      where: {
        id: userId,
      },
      data: {
        role: input.role,
      },
      select: userSelect,
    });

    await tx.session.deleteMany({
      where: {
        userId,
      },
    });

    return user;
  });
}

export async function deleteUser(
  actorId: string,
  userId: string,
) {
  if (actorId === userId) {
    throw new ApiError(
      "You cannot delete your own account",
      409,
    );
  }

  return adminTransaction(actorId, async (tx) => {
    const target = await tx.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!target) {
      throw new ApiError("User not found", 404);
    }

    if (target.role === "ADMIN") {
      const adminCount = await tx.user.count({
        where: { role: "ADMIN" },
      });

      if (adminCount <= 1) {
        throw new ApiError(
          "The last admin cannot be deleted",
          409,
        );
      }
    }

    await tx.task.deleteMany({
      where: {
        OR: [
          { assigneeId: userId },
          {
            project: {
              ownerId: userId,
            },
          },
        ],
      },
    });

    await tx.project.deleteMany({
      where: {
        ownerId: userId,
      },
    });

    await tx.user.delete({
      where: {
        id: userId,
      },
    });

    return { success: true };
  });
}