"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  ArrowRight,
  Download,
  LoaderCircle,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  apiRequest,
  getErrorMessage,
} from "@/lib/client-api";

import { useWorkspaceUser } from "@/components/layout/app-shell";

import type { Project } from "@/types/project";

import type {
  Task,
  TaskInput,
  TaskStatus,
  TaskPriority,
} from "@/types/task";

const columns: {
  status: TaskStatus;
  label: string;
  color: string;
}[] = [
  {
    status: "TODO",
    label: "To do",
    color: "bg-slate-400",
  },
  {
    status: "IN_PROGRESS",
    label: "In progress",
    color: "bg-amber-500",
  },
  {
    status: "DONE",
    label: "Done",
    color: "bg-emerald-500",
  },
];

const nextStatus: Record<TaskStatus, TaskStatus | null> = {
  TODO: "IN_PROGRESS",
  IN_PROGRESS: "DONE",
  DONE: null,
};

const priorityStyles: Record<TaskPriority, string> = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-amber-50 text-amber-700",
  HIGH: "bg-red-50 text-red-700",
};

const acceptFiles = ".pdf,.png,.jpg,.jpeg,.docx";

function todayInJakarta() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function createInitialForm(project: Project): TaskInput {
  return {
    title: "",
    description: "",
    assigneeId: project.members[0]?.userId ?? "",
    dueDate: todayInJakarta(),
    priority: "MEDIUM",
  };
}

function validateFile(file: File) {
  if (
    !/\.(pdf|png|jpe?g|docx)$/i.test(file.name)
  ) {
    throw new Error(
      "Only PDF, PNG, JPG and DOCX files are allowed.",
    );
  }

  if (file.size > 2 * 1024 * 1024) {
    throw new Error("File size must not exceed 2 MB.");
  }

  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }
}

export default function TaskBoard({
  project,
}: {
  project: Project;
}) {
  const user = useWorkspaceUser();

  const basePath = `/api/projects/${project.id}/tasks`;

  const canDownload = project.members.some(
    (member) => member.userId === user.id,
  );

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TaskStatus | "">("");
  const [assignee, setAssignee] = useState("");

  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [editing, setEditing] = useState<Task | null>(null);

  const [form, setForm] = useState<TaskInput>(
    createInitialForm(project),
  );

  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const query = new URLSearchParams();

    if (search.trim()) {
      query.set("q", search.trim());
    }

    if (status) {
      query.set("status", status);
    }

    if (assignee) {
      query.set("assigneeId", assignee);
    }

    apiRequest<{ tasks: Task[] }>(
      `${basePath}?${query.toString()}`,
      {
        signal: controller.signal,
      },
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setTasks(result.tasks);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLoadError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [
    basePath,
    search,
    status,
    assignee,
    revision,
  ]);

  function refreshTasks() {
    setLoadError("");
    setLoading(true);
    setRevision((current) => current + 1);
  }

  function resetForm() {
    setShowForm(false);
    setEditing(null);
    setFile(null);
    setForm(createInitialForm(project));
  }

  function openCreate() {
    setEditing(null);
    setForm(createInitialForm(project));
    setFile(null);
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function openEdit(task: Task) {
    setEditing(task);

    setForm({
      title: task.title,
      description: task.description,
      assigneeId: task.assigneeId,
      dueDate: task.dueDate.slice(0, 10),
      priority: task.priority,
    });

    setFile(null);
    setError("");
    setNotice("");
    setShowForm(true);
  }

  async function uploadFile(taskId: string, selected: File) {
    validateFile(selected);

    const body = new FormData();

    body.append("file", selected);

    await apiRequest(
      `${basePath}/${taskId}/attachments`,
      {
        method: "POST",
        body,
      },
    );
  }

  async function handleSave(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setBusy(true);
    setError("");
    setNotice("");

    try {
      if (file) {
        validateFile(file);
      }

      const payload: Partial<TaskInput> = {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
      };

      if (
        editing &&
        payload.dueDate === editing.dueDate.slice(0, 10)
      ) {
        delete payload.dueDate;
      }

      const result = await apiRequest<{
        task: Task;
      }>(
        editing
          ? `${basePath}/${editing.id}`
          : basePath,
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );

      let attachmentError = "";

      if (file) {
        try {
          await uploadFile(result.task.id, file);
        } catch (error) {
          attachmentError = getErrorMessage(error);
        }
      }

      if (!editing) {
        setSearch("");
        setStatus("");
        setAssignee("");
      }

      setNotice(
        editing
          ? "Task updated successfully."
          : "Task created successfully.",
      );

      if (attachmentError) {
        setError(
          `Task saved, but attachment upload failed: ${attachmentError}. Retry uploading from the task card.`,
        );
      }

      resetForm();
      refreshTasks();
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function runAction(
    action: () => Promise<unknown>,
    message: string,
  ) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await action();

      setNotice(message);
      refreshTasks();
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function handleAdvance(task: Task) {
    const next = nextStatus[task.status];

    if (!next) {
      return;
    }

    void runAction(
      () =>
        apiRequest(`${basePath}/${task.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            status: next,
          }),
        }),
      "Task status updated.",
    );
  }

  function handleDelete(task: Task) {
    if (
      !window.confirm(
        `Delete "${task.title}" and its attachments?`,
      )
    ) {
      return;
    }

    if (editing?.id === task.id) {
      resetForm();
    }

    void runAction(
      () =>
        apiRequest(`${basePath}/${task.id}`, {
          method: "DELETE",
        }),
      "Task deleted successfully.",
    );
  }

  function handleDeleteAttachment(
    taskId: string,
    attachmentId: string,
  ) {
    if (
      !window.confirm("Delete this attachment?")
    ) {
      return;
    }

    void runAction(
      () =>
        apiRequest(
          `${basePath}/${taskId}/attachments/${attachmentId}`,
          {
            method: "DELETE",
          },
        ),
      "Attachment deleted successfully.",
    );
  }

  const visibleColumns = status
    ? columns.filter(
        (column) => column.status === status,
      )
    : columns;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Task board
        </h2>

        <button
          type="button"
          className="ui-button"
          disabled={busy || showForm}
          onClick={openCreate}
        >
          <Plus size={18} />
          New task
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          {notice}
        </div>
      )}

      {showForm && (
        <div className="ui-card">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-semibold">
              {editing ? "Edit task" : "Create task"}
            </h3>

            <button
              type="button"
              aria-label="Close task form"
              disabled={busy}
              onClick={resetForm}
              className="rounded-lg p-2 hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          </div>

          <form
            key={editing?.id ?? "create"}
            onSubmit={handleSave}
            className="space-y-4"
          >
            <label className="block text-sm font-medium">
              Title

              <input
                className="ui-input mt-2"
                value={form.title}
                maxLength={150}
                onChange={(event) =>
                  setForm({
                    ...form,
                    title: event.target.value,
                  })
                }
                required
              />
            </label>

            <label className="block text-sm font-medium">
              Description

              <textarea
                className="ui-input mt-2 min-h-24"
                value={form.description}
                maxLength={5000}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
                required
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-sm font-medium">
                Assignee

                <select
                  className="ui-input mt-2"
                  value={form.assigneeId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      assigneeId: event.target.value,
                    })
                  }
                  required
                >
                  {project.members.map((member) => (
                    <option
                      key={member.userId}
                      value={member.userId}
                    >
                      {member.user.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium">
                Due date

                <input
                  type="date"
                  className="ui-input mt-2"
                  min={
                    editing &&
                    form.dueDate === editing.dueDate.slice(0, 10)
                      ? undefined
                      : todayInJakarta()
                  }
                  value={form.dueDate}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      dueDate: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label className="block text-sm font-medium">
                Priority

                <select
                  className="ui-input mt-2"
                  value={form.priority}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      priority:
                        event.target.value as TaskPriority,
                    })
                  }
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </label>
            </div>

            <label className="block text-sm font-medium">
              Attachment (optional)

              <input
                type="file"
                className="ui-input mt-2"
                accept={acceptFiles}
                onChange={(event) =>
                  setFile(event.target.files?.[0] ?? null)
                }
              />

              <span className="mt-2 block text-xs text-slate-500">
                PDF, PNG, JPG, DOCX — maximum 2 MB.
              </span>
            </label>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                className="ui-button-secondary"
                disabled={busy}
                onClick={resetForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="ui-button"
                disabled={
                  busy ||
                  !form.title.trim() ||
                  !form.description.trim()
                }
              >
                {busy && (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                )}

                {editing ? "Save changes" : "Create task"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search tasks"
            className="ui-input pl-10"
            placeholder="Search tasks..."
            maxLength={150}
            value={search}
            onChange={(event) => {
              setLoading(true);
              setLoadError("");
              setSearch(event.target.value);
            }}
          />
        </div>

        <select
          aria-label="Filter by status"
          className="ui-input"
          value={status}
          onChange={(event) => {
            setLoading(true);
            setLoadError("");
            setStatus(
              event.target.value as TaskStatus | "",
            );
          }}
        >
          <option value="">All statuses</option>
          <option value="TODO">To do</option>
          <option value="IN_PROGRESS">
            In progress
          </option>
          <option value="DONE">Done</option>
        </select>

        <select
          aria-label="Filter by assignee"
          className="ui-input"
          value={assignee}
          onChange={(event) => {
            setLoading(true);
            setLoadError("");
            setAssignee(event.target.value);
          }}
        >
          <option value="">All assignees</option>

          {project.members.map((member) => (
            <option
              key={member.userId}
              value={member.userId}
            >
              {member.user.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="ui-card flex items-center justify-center gap-3 py-10 text-sm text-slate-500">
          <LoaderCircle
            size={20}
            className="animate-spin"
          />
          Loading tasks...
        </div>
      ) : loadError ? (
        <div className="ui-card text-sm text-red-600">
          <p role="alert">{loadError}</p>

          <button
            type="button"
            onClick={refreshTasks}
            className="mt-3 font-medium underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {visibleColumns.map((column) => {
            const columnTasks = tasks.filter(
              (task) => task.status === column.status,
            );

            return (
              <div
                key={column.status}
                className="rounded-xl border border-slate-200 bg-slate-100/70 p-3"
              >
                <div className="mb-4 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${column.color}`}
                    />

                    <h3 className="text-sm font-semibold">
                      {column.label}
                    </h3>
                  </div>

                  <span className="rounded-full bg-white px-2 py-1 text-xs text-slate-600">
                    {columnTasks.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {columnTasks.length === 0 && (
                    <p className="rounded-lg border border-dashed border-slate-300 px-3 py-8 text-center text-sm text-slate-500">
                      No tasks
                    </p>
                  )}

                  {columnTasks.map((task) => (
                    <article
                      key={task.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${priorityStyles[task.priority]}`}
                      >
                        {task.priority}
                      </span>

                      <h4 className="mt-3 break-words text-sm font-semibold">
                        {task.title}
                      </h4>

                      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-500">
                        {task.description}
                      </p>

                      <div className="mt-4 space-y-1 text-xs text-slate-600">
                        <p>
                          Assignee: {task.assignee.user.name}
                        </p>

                        <p>
                          Due: {task.dueDate.slice(0, 10)}
                        </p>
                      </div>

                      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                        {task.attachments.map((attachment) => (
                          <div
                            key={attachment.id}
                            className="flex items-center gap-2 rounded-lg bg-slate-50 p-2"
                          >
                            <Paperclip
                              size={14}
                              className="shrink-0 text-slate-500"
                            />

                            <span
                              title={attachment.filename}
                              className="min-w-0 flex-1 truncate text-xs"
                            >
                              {attachment.filename}
                            </span>

                            {canDownload && (
                              <a
                                href={`${basePath}/${task.id}/attachments/${attachment.id}`}
                                download
                                title="Download attachment"
                                aria-label={`Download ${attachment.filename}`}
                                className="text-indigo-600"
                              >
                                <Download size={15} />
                              </a>
                            )}

                            <button
                              type="button"
                              title="Delete attachment"
                              aria-label={`Delete ${attachment.filename}`}
                              disabled={busy}
                              className="text-red-500"
                              onClick={() =>
                                handleDeleteAttachment(
                                  task.id,
                                  attachment.id,
                                )
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}

                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-indigo-600">
                          <Paperclip size={14} />
                          Add attachment

                          <input
                            type="file"
                            className="sr-only"
                            aria-label={`Add attachment to ${task.title}`}
                            accept={acceptFiles}
                            disabled={busy}
                            onChange={(event) => {
                              const file =
                                event.target.files?.[0];

                              event.target.value = "";

                              if (file) {
                                void runAction(
                                  () =>
                                    uploadFile(task.id, file),
                                  "Attachment uploaded.",
                                );
                              }
                            }}
                          />
                        </label>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            aria-label={`Edit ${task.title}`}
                            title="Edit task"
                            disabled={busy || showForm}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                            onClick={() => openEdit(task)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            aria-label={`Delete ${task.title}`}
                            title="Delete task"
                            disabled={busy}
                            className="rounded p-1.5 text-red-500 hover:bg-red-50"
                            onClick={() =>
                              handleDelete(task)
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        {nextStatus[task.status] && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleAdvance(task)
                            }
                            className="flex items-center gap-1 text-xs font-medium text-indigo-600"
                          >
                            {task.status === "TODO"
                              ? "Start task"
                              : "Complete"}
                            <ArrowRight size={15} />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}