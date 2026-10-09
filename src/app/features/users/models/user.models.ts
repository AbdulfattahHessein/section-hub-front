import { UserType } from '../../../core/auth/user-type';

export interface User {
  id: string;
  name: string;
  email: string;
  universityCode?: string | null;
  isActive: boolean;
  userType?: UserType;
  roles: string[];
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  roleName: string;
  userType: UserType;
  universityCode?: string | null;
}

export interface UpdateUserPayload {
  name: string;
  universityCode?: string | null;
  userType?: UserType;
}

export interface Role {
  id: string;
  name: string;
  description?: string | null;
  usersCount: number;
  permissionsCount: number;
}

export type UsersFilter = {
  searchTerm?: string | null;
  roleName?: string | null;
  userType?: UserType | null;
  isActive?: boolean | null;
  page: number;
  pageSize: number;
};
