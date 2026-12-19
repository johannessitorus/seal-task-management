import "dotenv/config";

import { prisma } from "../src/lib/prisma";
import {
  hashPassword,
  verifyPassword,
} from "../src/lib/password";

const DEMO_PASSWORD = "SealDemo!2027";

const DAYS_IN_MS = 24 * 60 * 60 * 1000;

function futureDate(days: number): Date {
  return new Date(Date.now() + days * DAYS_IN_MS);
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seeding is disabled in production.");
  }

  console.log("Seeding database...");

  const userData = [
    {
      name: "Demo Admin",
      email: "admin@example.com",
      role: "ADMIN",
    },
    {
      name: "Demo Member One",
      email: "member1@example.com",
      role: "MEMBER",
    },
    {
      name: "Demo Member Two",
      email: "member2@example.com",
      role: "MEMBER",
    },
  ] as const;

  const users = [];

  for (const data of userData) {
    const user = await prisma.user.upsert({
      where: {
        email: data.email,
      },
      update: {
        name: data.name,
        role: data.role,
        emailVerified: true,
      },
      create: {
        ...data,
        emailVerified: true,
      },
    });

    const password = await hashPassword(DEMO_PASSWORD);

    if (
      !(await verifyPassword({
        password: DEMO_PASSWORD,
        hash: password,
      }))
    ) {
      throw new Error("Password hash verification failed.");
    }

    await prisma.account.upsert({
      where: {
        providerId_accountId: {
          providerId: "credential",
          accountId: user.id,
        },
      },
      update: {
        password,
      },
      create: {
        userId: user.id,
        accountId: user.id,
        providerId: "credential",
        password,
      },
    });

    users.push(user);
  }

  const [admin, member1, member2] = users;

  const projectData = [
    {
      id: "seed-project-1",
      name: "Website Development",
      description: "Development of a responsive company website.",
      ownerId: member1.id,
      memberIds: [member1.id, member2.id],
    },
    {
      id: "seed-project-2",
      name: "Internal Management System",
      description: "Development of an internal management application.",
      ownerId: member2.id,
      memberIds: [member2.id],
    },
  ];

  for (const project of projectData) {
    const { memberIds, ...data } = project;

    await prisma.project.upsert({
      where: {
        id: data.id,
      },
      update: data,
      create: data,
    });

    for (const userId of memberIds) {
      await prisma.projectMember.upsert({
        where: {
          projectId_userId: {
            projectId: project.id,
            userId,
          },
        },
        update: {},
        create: {
          projectId: project.id,
          userId,
        },
      });
    }
  }

  const tasks = [
    {
      id: "seed-task-1",
      projectId: "seed-project-1",
      assigneeId: member1.id,
      createdById: member1.id,
      title: "Design landing page",
      description: "Create the initial landing page design.",
      status: "TODO",
      priority: "HIGH",
      dueDate: futureDate(3),
    },
    {
      id: "seed-task-2",
      projectId: "seed-project-1",
      assigneeId: member2.id,
      createdById: member1.id,
      title: "Develop navigation components",
      description: "Implement responsive website navigation.",
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      dueDate: futureDate(5),
    },
    {
      id: "seed-task-3",
      projectId: "seed-project-1",
      assigneeId: member1.id,
      createdById: member1.id,
      title: "Analyze website requirements",
      description: "Identify functional requirements.",
      status: "DONE",
      priority: "LOW",
      dueDate: futureDate(2),
    },
    {
      id: "seed-task-4",
      projectId: "seed-project-2",
      assigneeId: member2.id,
      createdById: member2.id,
      title: "Design database schema",
      description: "Prepare the relational database structure.",
      status: "DONE",
      priority: "HIGH",
      dueDate: futureDate(4),
    },
    {
      id: "seed-task-5",
      projectId: "seed-project-2",
      assigneeId: member2.id,
      createdById: member2.id,
      title: "Implement REST API",
      description: "Develop core API endpoints.",
      status: "IN_PROGRESS",
      priority: "HIGH",
      dueDate: futureDate(7),
    },
    {
      id: "seed-task-6",
      projectId: "seed-project-2",
      assigneeId: member2.id,
      createdById: member2.id,
      title: "Perform functional testing",
      description: "Verify the application requirements.",
      status: "TODO",
      priority: "MEDIUM",
      dueDate: futureDate(10),
    },
  ] as const;

  for (const task of tasks) {
    await prisma.task.upsert({
      where: {
        id: task.id,
      },
      update: task,
      create: task,
    });
  }

  console.log("Database seeded successfully.");

  console.table([
    {
      email: admin.email,
      role: admin.role,
    },
    {
      email: member1.email,
      role: member1.role,
    },
    {
      email: member2.email,
      role: member2.role,
    },
  ]);

  console.log("Projects:", await prisma.project.count());
  console.log("Tasks:", await prisma.task.count());
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });