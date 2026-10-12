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

export interface UsersFilter {
  searchTerm?: string | null;
  roleName?: string | null;
  userType?: UserType | null;
  isActive?: boolean | null;
  page: number;
  pageSize: number;
}

export interface UserTypeCount {
  userType: UserType;
  count: number;
}

export interface RoleCount {
  roleName: string;
  count: number;
}

export interface UserStats {
  total: number;
  active: number;
  inactive: number;
  staffCount: number;
  assistantsCount: number;
  studentsCount: number;
}

export interface UserImportRowError {
  row: number;
  name?: string | null;
  universityCode?: string | null;
  reason: string;
}

export interface UserImportResult {
  total: number;
  created: number;
  skipped: number;
  errors: UserImportRowError[];
}
