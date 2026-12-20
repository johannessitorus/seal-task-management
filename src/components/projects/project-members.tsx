"use client";

import { useState, type FormEvent } from "react";

import {
  LoaderCircle,
  UserPlus,
  UserMinus,
} from "lucide-react";

import {
  apiRequest,
  getErrorMessage,
} from "@/lib/client-api";

import { useWorkspaceUser } from "@/components/layout/app-shell";

import type {
  Project,
  ProjectMember,
} from "@/types/project";

export default function ProjectMembers({
  project,
  onChange,
}: {
  project: Project;
  onChange: (project: Project) => void;
}) {
  const user = useWorkspaceUser();

  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const canManage =
    user.role === "ADMIN" ||
    project.ownerId === user.id;

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");

    try {
      const result = await apiRequest<{
        member: ProjectMember;
      }>(`/api/projects/${project.id}/members`, {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      onChange({
        ...project,
        members: [
          ...project.members,
          result.member,
        ],
      });

      setEmail("");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(member: ProjectMember) {
    if (
      !window.confirm(
        `Remove ${member.user.name} from this project?`,
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await apiRequest(
        `/api/projects/${project.id}/members/${member.userId}`,
        {
          method: "DELETE",
        },
      );

      onChange({
        ...project,
        members: project.members.filter(
          (item) => item.userId !== member.userId,
        ),
      });
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ui-card">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Project members
        </h2>

        <span className="text-sm text-slate-500">
          {project.members.length} members
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {canManage && (
        <form
          onSubmit={handleAdd}
          className="mb-5 flex flex-wrap gap-3"
        >
          <input
            type="email"
            aria-label="Member email"
            className="ui-input flex-1"
            placeholder="Enter member email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            required
          />

          <button
            type="submit"
            className="ui-button"
            disabled={busy}
          >
            {busy ? (
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
            ) : (
              <UserPlus size={17} />
            )}

            Add member
          </button>
        </form>
      )}

      <div className="divide-y divide-slate-100">
        {project.members.map((member) => (
          <div
            key={member.userId}
            className="flex items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {member.user.name}
              </p>

              <p className="truncate text-xs text-slate-500">
                {member.user.email}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                {member.userId === project.ownerId
                  ? "Owner"
                  : "Member"}
              </span>

              {canManage &&
                member.userId !== project.ownerId && (
                  <button
                    type="button"
                    title="Remove member"
                    aria-label={`Remove ${member.user.name}`}
                    disabled={busy}
                    onClick={() => handleRemove(member)}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                  >
                    <UserMinus size={17} />
                  </button>
                )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}