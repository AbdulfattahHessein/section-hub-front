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
  canEnroll: boolean;
  canTeach: boolean;
  canLead: boolean;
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
