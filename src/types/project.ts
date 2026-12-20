export type ProjectUser = {
  id: string;
  name: string;
  email: string;
};

export type ProjectMember = {
  userId: string;
  joinedAt: string;
  user: ProjectUser;
};

export type Project = {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;

  owner: ProjectUser;
  members: ProjectMember[];

  _count: {
    tasks: number;
  };
};

export type ProjectInput = {
  name: string;
  description: string;
};