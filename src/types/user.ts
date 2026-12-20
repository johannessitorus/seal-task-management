export type UserRole = "ADMIN" | "MEMBER";

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
};