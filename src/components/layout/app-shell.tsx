"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Layers,
  LayoutGrid,
  LogOut,
  LoaderCircle,
  Users,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";

export type WorkspaceUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

const WorkspaceContext =
  createContext<WorkspaceUser | null>(null);

export function useWorkspaceUser() {
  const user = useContext(WorkspaceContext);

  if (!user) {
    throw new Error("Workspace user is unavailable.");
  }

  return user;
}

export default function AppShell({
  user,
  children,
}: {
  user: WorkspaceUser;
  children: ReactNode;
}) {
  const pathname = usePathname();

  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name[0]?.toUpperCase())
    .join("");

  const projectsActive =
    pathname === "/dashboard" ||
    pathname.startsWith("/projects/");

  async function handleSignOut() {
    setSigningOut(true);
    setError("");

    try {
      const result = await authClient.signOut();

      if (result.error) {
        setError("Failed to sign out. Please try again.");
        return;
      }

      window.location.replace("/login");
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <WorkspaceContext.Provider value={user}>
      <div className="min-h-screen lg:flex">
        <aside className="flex flex-col bg-slate-950 text-white lg:fixed lg:inset-y-0 lg:w-64">
          <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
            <div className="rounded-lg bg-indigo-600 p-2.5">
              <Layers size={22} />
            </div>

            <div>
              <p className="font-semibold">
                SEAL
              </p>

              <p className="text-xs text-slate-400">
                Task Management
              </p>
            </div>
          </div>

          <nav className="flex gap-2 p-4 lg:flex-1 lg:flex-col">
  <Link
    href="/dashboard"
    className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
      projectsActive
        ? "bg-indigo-600 text-white"
        : "text-slate-400 hover:bg-slate-800 hover:text-white"
    }`}
  >
    <LayoutGrid size={19} />
    Projects
  </Link>

  {user.role === "ADMIN" && (
    <Link
      href="/admin/users"
      className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
        pathname.startsWith("/admin")
          ? "bg-indigo-600 text-white"
          : "text-slate-400 hover:bg-slate-800 hover:text-white"
      }`}
    >
      <Users size={19} />
      Users
    </Link>
  )}
</nav>

          <div className="border-t border-slate-800 p-4">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold">
                {initials}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {user.name}
                </p>

                <p className="text-xs text-slate-400">
                  {user.role === "ADMIN"
                    ? "Administrator"
                    : "Member"}
                </p>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="mb-3 text-xs text-red-400"
              >
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              {signingOut ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <LogOut size={18} />
              )}

              Sign out
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1 lg:ml-64">
          <header className="flex min-h-16 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
            <span className="text-sm font-medium text-slate-600">
              Workspace
            </span>

            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              {user.role}
            </span>
          </header>

          <main className="mx-auto max-w-7xl p-5 sm:p-8">
            {children}
          </main>
        </div>
      </div>
    </WorkspaceContext.Provider>
  );
}