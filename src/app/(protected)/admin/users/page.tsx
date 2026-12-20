import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { auth } from "@/lib/auth";

import UserManagement from "@/components/admin/user-management";

export const metadata: Metadata = {
  title: "User Management",
};

async function AdminContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return <UserManagement />;
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-500">
          Loading user management...
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}