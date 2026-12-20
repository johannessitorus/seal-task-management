"use client";

import { useEffect, useState } from "react";

import {
  LoaderCircle,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";

import {
  apiRequest,
  getErrorMessage,
} from "@/lib/client-api";

import { useWorkspaceUser } from "@/components/layout/app-shell";

import type {
  ManagedUser,
  UserRole,
} from "@/types/user";

export default function UserManagement() {
  const currentUser = useWorkspaceUser();

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] =
    useState<UserRole | "">("");

  const [busyId, setBusyId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    apiRequest<{ users: ManagedUser[] }>(
      "/api/admin/users",
      {
        signal: controller.signal,
      },
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setUsers(result.users);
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
  }, [revision]);

  const adminCount = users.filter(
    (user) => user.role === "ADMIN",
  ).length;

  const memberCount = users.filter(
    (user) => user.role === "MEMBER",
  ).length;

  const query = search.trim().toLowerCase();

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query);

    const matchesRole =
      !roleFilter || user.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  function refreshUsers() {
    setLoading(true);
    setError("");
    setRevision((current) => current + 1);
  }

  async function handleRoleChange(
    user: ManagedUser,
    role: UserRole,
  ) {
    if (
      user.id === currentUser.id ||
      user.role === role
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Change ${user.name}'s role to ${role}? The user's active sessions will be revoked.`,
    );

    if (!confirmed) {
      return;
    }

    setBusyId(user.id);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest<{
        user: ManagedUser;
      }>(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          role,
        }),
      });

      setUsers((current) =>
        current.map((item) =>
          item.id === result.user.id
            ? result.user
            : item,
        ),
      );

      setNotice("User role updated successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(user: ManagedUser) {
    if (user.id === currentUser.id) {
      return;
    }

    const confirmed = window.confirm(
      `Delete ${user.name}? All projects owned by this user, tasks assigned to this user, and their associated attachments will also be deleted. This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setBusyId(user.id);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/users/${user.id}`,
        {
          method: "DELETE",
        },
      );

      setUsers((current) =>
        current.filter(
          (item) => item.id !== user.id,
        ),
      );

      setNotice("User deleted successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          User management
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Manage registered users and their access permissions.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="ui-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
              <Users size={21} />
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Total users
              </p>

              <p className="mt-1 text-2xl font-semibold">
                {loading ? "—" : users.length}
              </p>
            </div>
          </div>
        </div>

        <div className="ui-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-3 text-amber-600">
              <ShieldCheck size={21} />
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Administrators
              </p>

              <p className="mt-1 text-2xl font-semibold">
                {loading ? "—" : adminCount}
              </p>
            </div>
          </div>
        </div>

        <div className="ui-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-3 text-emerald-600">
              <UserRound size={21} />
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Members
              </p>

              <p className="mt-1 text-2xl font-semibold">
                {loading ? "—" : memberCount}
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

          <button
            type="button"
            disabled={busyId !== null}
            onClick={refreshUsers}
            className="font-medium underline"
          >
            Refresh users
          </button>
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Registered users
        </h2>

        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              aria-label="Search users"
              className="ui-input pl-10"
              placeholder="Search users..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            aria-label="Filter by role"
            className="ui-input w-auto"
            value={roleFilter}
            onChange={(event) =>
              setRoleFilter(
                event.target.value as UserRole | "",
              )
            }
          >
            <option value="">
              All roles
            </option>

            <option value="ADMIN">
              Admin
            </option>

            <option value="MEMBER">
              Member
            </option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="ui-card flex items-center justify-center gap-3 py-12 text-sm text-slate-500">
          <LoaderCircle
            size={20}
            className="animate-spin"
          />

          Loading users...
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="ui-card flex flex-col items-center py-12 text-center">
          <Users
            size={36}
            className="mb-4 text-slate-400"
          />

          <h3 className="font-medium">
            {error
              ? "Unable to load users"
              : "No matching users"}
          </h3>

          {!error && (
            <p className="mt-2 text-sm text-slate-500">
              Try a different search term or role.
            </p>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">
                    Name
                  </th>

                  <th className="px-5 py-4">
                    Email
                  </th>

                  <th className="px-5 py-4">
                    Role
                  </th>

                  <th className="px-5 py-4">
                    Joined
                  </th>

                  <th className="px-5 py-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => {
                  const isCurrentUser =
                    user.id === currentUser.id;

                  const isLastAdmin =
                    user.role === "ADMIN" &&
                    adminCount <= 1;

                  const disabled =
                    busyId !== null ||
                    isCurrentUser ||
                    isLastAdmin;

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                            {user.name
                              .trim()
                              .slice(0, 1)
                              .toUpperCase()}
                          </span>

                          <div>
                            <p className="font-medium">
                              {user.name}
                            </p>

                            {isCurrentUser && (
                              <p className="text-xs text-slate-500">
                                You
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {user.email}
                      </td>

                      <td className="px-5 py-4">
                        <select
                          aria-label={`Role for ${user.name}`}
                          className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                            user.role === "ADMIN"
                              ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 bg-slate-50 text-slate-600"
                          }`}
                          value={user.role}
                          disabled={disabled}
                          onChange={(event) =>
                            handleRoleChange(
                              user,
                              event.target.value as UserRole,
                            )
                          }
                        >
                          <option value="ADMIN">
                            ADMIN
                          </option>

                          <option value="MEMBER">
                            MEMBER
                          </option>
                        </select>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {new Date(
                          user.createdAt,
                        ).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          title={
                            isCurrentUser
                              ? "You cannot delete your own account"
                              : "Delete user"
                          }
                          aria-label={`Delete ${user.name}`}
                          disabled={disabled}
                          onClick={() =>
                            handleDelete(user)
                          }
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-30"
                        >
                          {busyId === user.id ? (
                            <LoaderCircle
                              size={18}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2 size={18} />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
            Showing {filteredUsers.length} of {users.length} users
          </div>
        </div>
      )}
    </section>
  );
}