import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";
import {
  assertSameOrigin,
  errorResponse,
  parseBody,
} from "@/lib/api";
import { addMemberSchema } from "@/validations/project";
import { addProjectMember } from "@/services/project";

type Context = {
  params: Promise<{ projectId: string }>;
};

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);

    const { projectId } = await context.params;
    const user = await requireAuth(request.headers);
    const input = await parseBody(request, addMemberSchema);

    const member = await addProjectMember(
      projectId,
      user,
      input.email,
    );

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}