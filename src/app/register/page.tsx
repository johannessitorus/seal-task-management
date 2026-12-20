import type { Metadata } from "next";
import AuthForm from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Register",
};

export default function RegisterPage() {
  return (
    <AuthForm
      mode="register"
      providers={{
        google: Boolean(
          process.env.GOOGLE_CLIENT_ID &&
          process.env.GOOGLE_CLIENT_SECRET
        ),
        github: Boolean(
          process.env.GITHUB_CLIENT_ID &&
          process.env.GITHUB_CLIENT_SECRET
        ),
      }}
    />
  );
}