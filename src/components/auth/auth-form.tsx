"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

import {
  ArrowRight,
  Eye,
  EyeOff,
  Layers,
  LoaderCircle,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";

type AuthFormProps = {
  mode: "login" | "register";
  providers: {
    google: boolean;
    github: boolean;
  };
};

export default function AuthForm({
  mode,
  providers,
}: AuthFormProps) {
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setBusy("email");

    try {
      const result = isRegister
        ? await authClient.signUp.email({
            name: name.trim(),
            email: email.trim(),
            password,
          })
        : await authClient.signIn.email({
            email: email.trim(),
            password,
          });

      if (result.error) {
        setError(
          result.error.message ?? "Authentication failed.",
        );

        return;
      }

      window.location.replace("/dashboard");
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function handleSocial(
    provider: "google" | "github",
  ) {
    setError("");
    setBusy(provider);

    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: "/dashboard",
      });

      if (result.error) {
        setError(
          result.error.message ?? "Social sign-in failed.",
        );
      }
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[42%_58%]">
      <aside className="hidden flex-col justify-between bg-slate-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-600 p-3">
            <Layers size={24} />
          </div>

          <div>
            <p className="text-xl font-semibold">
              SEAL
            </p>

            <p className="text-sm text-slate-400">
              Task Management
            </p>
          </div>
        </div>

        <div className="max-w-md">
          <h1 className="text-4xl font-semibold leading-tight">
            Organize projects.
            <br />
            Manage tasks.
            <br />
            Work together.
          </h1>

          <p className="mt-5 leading-relaxed text-slate-400">
            Manage your projects and collaborate with your team
            in one workspace.
          </p>
        </div>

        <p className="text-sm text-slate-500">
          SEAL Task Management
        </p>
      </aside>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="rounded-xl bg-indigo-600 p-3 text-white">
              <Layers size={22} />
            </div>

            <span className="font-semibold">
              SEAL Task Management
            </span>
          </div>

          <h2 className="text-3xl font-semibold tracking-tight">
            {isRegister
              ? "Create an account"
              : "Welcome back"}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {isRegister
              ? "Create your account to get started."
              : "Sign in to access your workspace."}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5"
          >
            {isRegister && (
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-medium"
                >
                  Full name
                </label>

                <input
                  id="name"
                  className="ui-input"
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  placeholder="Your full name"
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                className="ui-input"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="name@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="ui-input pr-12"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Enter your password"
                  autoComplete={
                    isRegister
                      ? "new-password"
                      : "current-password"
                  }
                  minLength={isRegister ? 8 : undefined}
                  maxLength={128}
                  required
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>

              {isRegister && (
                <p className="mt-2 text-xs text-slate-500">
                  Use at least 8 characters.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy !== null}
              className="ui-button w-full"
            >
              {busy === "email" ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <>
                  {isRegister ? "Create account" : "Sign in"}
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {(providers.google || providers.github) && (
            <>
              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />

                <span className="text-xs text-slate-500">
                  OR CONTINUE WITH
                </span>

                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="flex gap-3">
                {providers.google && (
                  <button
                    type="button"
                    className="ui-button-secondary flex-1"
                    disabled={busy !== null}
                    onClick={() => handleSocial("google")}
                  >
                    {busy === "google" && (
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                      />
                    )}

                    Google
                  </button>
                )}

                {providers.github && (
                  <button
                    type="button"
                    className="ui-button-secondary flex-1"
                    disabled={busy !== null}
                    onClick={() => handleSocial("github")}
                  >
                    {busy === "github" && (
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                      />
                    )}

                    GitHub
                  </button>
                )}
              </div>
            </>
          )}

          <p className="mt-8 text-center text-sm text-slate-500">
            {isRegister
              ? "Already have an account? "
              : "Don't have an account? "}

            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-medium text-indigo-600 hover:underline"
            >
              {isRegister
                ? "Sign in"
                : "Create an account"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}