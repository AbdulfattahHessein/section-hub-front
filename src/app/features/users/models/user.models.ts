export const RoleNames = ['Admin', 'LeadInstructor', 'TA', 'Student'] as const;
export type RoleName = (typeof RoleNames)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  universityCode?: string | null;
  isActive: boolean;
  roles: string[];
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  roleName: string;
  universityCode?: string | null;
}

export interface UpdateUserPayload {
  name: string;
  universityCode?: string | null;
}

export interface Role {
  id: string;
  name: string;
  description?: string | null;
  usersCount: number;
  permissionsCount: number;
}

export interface UsersFilter {
  searchTerm?: string;
  roleName?: string;
  isActive?: boolean;
  page: number;
  pageSize: number;
}
