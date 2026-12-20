"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";

import {
  ArrowUpRight,
  ClipboardList,
  FolderKanban,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";

import {
  apiRequest,
  getErrorMessage,
} from "@/lib/client-api";

import { useWorkspaceUser } from "@/components/layout/app-shell";

import type {
  Project,
  ProjectInput,
} from "@/types/project";

const initialForm: ProjectInput = {
  name: "",
  description: "",
};

export default function DashboardPage() {
  const user = useWorkspaceUser();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] =
    useState<Project | null>(null);

  const [form, setForm] = useState<ProjectInput>(initialForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const controller = new AbortController();

    apiRequest<{ projects: Project[] }>("/api/projects", {
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setProjects(result.projects);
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
  }, [reloadKey]);

  const normalizedSearch = search.trim().toLowerCase();

  const filteredProjects = projects.filter((project) => {
    return (
      project.name.toLowerCase().includes(normalizedSearch) ||
      (project.description ?? "")
        .toLowerCase()
        .includes(normalizedSearch)
    );
  });

  const ownedProjects = projects.filter(
    (project) => project.ownerId === user.id,
  ).length;

  const totalTasks = projects.reduce(
    (total, project) => total + project._count.tasks,
    0,
  );

  function canManageProject(project: Project) {
    return (
      user.role === "ADMIN" ||
      project.ownerId === user.id
    );
  }

  function openCreateForm() {
    setEditingProject(null);
    setForm(initialForm);
    setShowForm(true);
    setError("");
    setNotice("");
  }

  function openEditForm(project: Project) {
    setEditingProject(project);

    setForm({
      name: project.name,
      description: project.description ?? "",
    });

    setShowForm(true);
    setError("");
    setNotice("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function closeForm() {
    setShowForm(false);
    setEditingProject(null);
    setForm(initialForm);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const isEditing = Boolean(editingProject);

      const path = editingProject
        ? `/api/projects/${editingProject.id}`
        : "/api/projects";

      const result = await apiRequest<{ project: Project }>(
        path,
        {
          method: isEditing ? "PATCH" : "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            description: form.description.trim(),
          }),
        },
      );

      setProjects((current) =>
        isEditing
          ? current.map((project) =>
              project.id === result.project.id
                ? result.project
                : project,
            )
          : [result.project, ...current],
      );

      setNotice(
        isEditing
          ? "Project updated successfully."
          : "Project created successfully.",
      );

      closeForm();
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project: Project) {
    const confirmed = window.confirm(
      `Delete "${project.name}"? Its tasks, memberships and attachments will also be deleted. This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(project.id);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/projects/${project.id}`,
        { method: "DELETE" },
      );

      setProjects((current) =>
        current.filter((item) => item.id !== project.id),
      );

      if (editingProject?.id === project.id) {
        closeForm();
      }

      setNotice("Project deleted successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  }

  function retryLoading() {
    setLoading(true);
    setError("");
    setReloadKey((current) => current + 1);
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Projects
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {user.role === "ADMIN"
              ? "Manage all projects in your workspace."
              : "Manage projects you own or participate in."}
          </p>
        </div>

        <button
          type="button"
          className="ui-button"
          disabled={loading || saving || deletingId !== null}
          onClick={openCreateForm}
        >
          <Plus size={18} />
          New project
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="ui-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
              <FolderKanban size={21} />
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Total projects
              </p>
              <p className="mt-1 text-2xl font-semibold">
                {loading ? "—" : projects.length}
              </p>
            </div>
          </div>
        </div>

        <div className="ui-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-3 text-emerald-600">
              <Users size={21} />
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Owned projects
              </p>
              <p className="mt-1 text-2xl font-semibold">
                {loading ? "—" : ownedProjects}
              </p>
            </div>
          </div>
        </div>

        <div className="ui-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-3 text-amber-600">
              <ClipboardList size={21} />
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Total tasks
              </p>
              <p className="mt-1 text-2xl font-semibold">
                {loading ? "—" : totalTasks}
              </p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error}</span>

          {!showForm && (
            <button
              type="button"
              onClick={retryLoading}
              className="font-medium underline"
            >
              Refresh projects
            </button>
          )}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          {notice}
        </div>
      )}

      {showForm && (
        <div className="ui-card">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              {editingProject
                ? "Edit project"
                : "Create project"}
            </h2>

            <button
              type="button"
              disabled={saving}
              onClick={closeForm}
              aria-label="Close form"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          </div>

          <form
            onSubmit={handleSave}
            className="space-y-4"
          >
            <div>
              <label
                htmlFor="project-name"
                className="mb-2 block text-sm font-medium"
              >
                Project name
              </label>

              <input
                id="project-name"
                className="ui-input"
                value={form.name}
                onChange={(event) =>
                  setForm({
                    ...form,
                    name: event.target.value,
                  })
                }
                placeholder="Enter project name"
                maxLength={100}
                required
              />
            </div>

            <div>
              <label
                htmlFor="project-description"
                className="mb-2 block text-sm font-medium"
              >
                Description
              </label>

              <textarea
                id="project-description"
                className="ui-input min-h-28 resize-y"
                value={form.description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
                placeholder="Describe your project"
                maxLength={1000}
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                className="ui-button-secondary"
                disabled={saving}
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="ui-button"
                disabled={
                  saving || form.name.trim().length === 0
                }
              >
                {saving && (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                )}

                {editingProject
                  ? "Save changes"
                  : "Create project"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {user.role === "ADMIN"
            ? "All projects"
            : "Your projects"}
        </h2>

        <div className="relative w-full sm:w-72">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search projects"
            className="ui-input pl-10"
            placeholder="Search projects..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="ui-card flex items-center justify-center gap-3 py-12 text-sm text-slate-500">
          <LoaderCircle
            size={20}
            className="animate-spin"
          />
          Loading projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="ui-card flex flex-col items-center py-12 text-center">
          <FolderKanban
            size={36}
            className="mb-4 text-slate-400"
          />

          <h3 className="font-medium">
            {error
              ? "Unable to load projects"
              : search
                ? "No matching projects"
                : "No projects yet"}
          </h3>

          {!error && (
            <p className="mt-2 text-sm text-slate-500">
              {search
                ? "Try a different search term."
                : "Create a project to get started."}
            </p>
          )}

          {!search && !error && (
            <button
              type="button"
              className="ui-button mt-5"
              onClick={openCreateForm}
            >
              <Plus size={17} />
              New project
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              className="ui-card flex flex-col transition hover:border-indigo-200 hover:shadow-md"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
                  <FolderKanban size={22} />
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                  {project.ownerId === user.id
                    ? "Owner"
                    : project.members.some(
                          (member) => member.userId === user.id,
                        )
                      ? "Member"
                      : "Admin access"}
                </span>
              </div>

              <Link
                href={`/projects/${project.id}`}
                className="font-semibold hover:text-indigo-600"
              >
                {project.name}
              </Link>

              <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-relaxed text-slate-500">
                {project.description || "No description"}
              </p>

              <div className="my-5 flex gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-2">
                  <ClipboardList size={16} />
                  {project._count.tasks} tasks
                </span>

                <span className="flex items-center gap-2">
                  <Users size={16} />
                  {project.members.length} members
                </span>
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <Link
                  href={`/projects/${project.id}`}
                  className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-800"
                >
                  Open project
                  <ArrowUpRight size={15} />
                </Link>

                {canManageProject(project) && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${project.name}`}
                      title="Edit project"
                      disabled={saving || deletingId !== null}
                      onClick={() => openEditForm(project)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      aria-label={`Delete ${project.name}`}
                      title="Delete project"
                      disabled={saving || deletingId !== null}
                      onClick={() => handleDelete(project)}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                    >
                      {deletingId === project.id ? (
                        <LoaderCircle
                          size={17}
                          className="animate-spin"
                        />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}