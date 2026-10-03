export interface Role {
  id: string;
  name: string;
  description?: string | null;
  usersCount: number;
  permissionsCount: number;
}

export interface RolePermissionRef {
  id: string;
  name: string;
  displayName: string;
}

export interface RoleDetails {
  id: string;
  name: string;
  description?: string | null;
  permissions: RolePermissionRef[];
}

export interface RolePayload {
  name: string;
  description?: string | null;
}

export interface Permission {
  id: string;
  name: string;
  displayName: string;
  resource: string;
  action: string;
}
