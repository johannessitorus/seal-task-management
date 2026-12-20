import { connection, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";
import {
  assertSameOrigin,
  errorResponse,
  parseBody,
} from "@/lib/api";
import { createProjectSchema } from "@/validations/project";
import {
  createProject,
  listProjects,
} from "@/services/project";

export async function GET(request: Request) {
  await connection();

  try {
    const user = await requireAuth(request.headers);
    const projects = await listProjects(user);

    return NextResponse.json({ projects });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);

    const user = await requireAuth(request.headers);
    const input = await parseBody(request, createProjectSchema);

    const project = await createProject(user, input);

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}