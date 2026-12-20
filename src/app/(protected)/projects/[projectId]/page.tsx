"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import {
  ArrowLeft,
  LoaderCircle,
} from "lucide-react";

import {
  apiRequest,
  getErrorMessage,
} from "@/lib/client-api";

import TaskBoard from "@/components/projects/task-board";
import ProjectMembers from "@/components/projects/project-members";

import type { Project } from "@/types/project";

export default function ProjectDetailPage() {
  const { projectId } = useParams<{
    projectId: string;
  }>();

  const [project, setProject] = useState<Project | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    apiRequest<{ project: Project }>(
      `/api/projects/${projectId}`,
      {
        signal: controller.signal,
      },
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setProject(result.project);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [projectId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
        <LoaderCircle
          size={20}
          className="animate-spin"
        />
        Loading project...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="ui-card space-y-4">
        <p role="alert" className="text-sm text-red-600">
          {error || "Project not found."}
        </p>

        <Link
          href="/dashboard"
          className="ui-button-secondary"
        >
          <ArrowLeft size={17} />
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={17} />
        Back to projects
      </Link>

      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          {project.name}
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          {project.description || "No description"}
        </p>

        <p className="mt-3 text-xs text-slate-500">
          Owned by {project.owner.name}
        </p>
      </header>

      <TaskBoard
        key={project.id}
        project={project}
      />

      <ProjectMembers
        project={project}
        onChange={setProject}
      />
    </section>
  );
}