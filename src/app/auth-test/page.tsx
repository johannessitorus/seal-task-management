"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function AuthTestPage() {
  const [error, setError] = useState("");

  async function signIn(provider: "google" | "github") {
    setError("");

    const result = await authClient.signIn.social({
      provider,
      callbackURL: "/api/me",
    });

    if (result.error) {
      setError(result.error.message ?? "Authentication failed.");
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">OAuth Test</h1>

      <button
        className="rounded border px-6 py-3"
        onClick={() => signIn("google")}
      >
        Continue with Google
      </button>

      <button
        className="rounded border px-6 py-3"
        onClick={() => signIn("github")}
      >
        Continue with GitHub
      </button>

      <button
        className="rounded border px-6 py-3"
        onClick={async () => {
          await authClient.signOut();
          setError("");
        }}
      >
        Sign Out
      </button>

      {error && <p className="text-red-500">{error}</p>}
    </main>
  );
}
