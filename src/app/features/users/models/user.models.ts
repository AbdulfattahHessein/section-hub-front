import { UserType } from '../../../core/auth/user-type';

export interface User {
  id: string;
  name: string;
  email: string;
  universityCode?: string | null;
  isActive: boolean;
  userType: UserType;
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

/** One row of the sheet as the preview read it, and what the import would do with it. */
export interface UserImportPreviewRow {
  row: number;
  name: string;
  universityCode: string;
  /** The sign-in address, generated from the university code. */
  email: string;
  /** The mailbox the sheet named for notices, or null when it named none. */
  notificationEmail: string | null;
  willCreate: boolean;
  reason: string | null;
}

/** The sheet read without writing anything: what the import will do, before it does it. */
export interface UserImportPreview {
  total: number;
  willCreate: number;
  skipped: number;
  rows: UserImportPreviewRow[];
}
