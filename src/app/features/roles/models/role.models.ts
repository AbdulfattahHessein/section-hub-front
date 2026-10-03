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

export interface RolePermissionRef {
  id: string;
  name: string;
  displayName: string;
}

export interface RoleDetails {
  id: string;
  name: string;
  description?: string | null;
  canEnroll: boolean;
  canTeach: boolean;
  canLead: boolean;
  permissions: RolePermissionRef[];
}

export interface RolePayload {
  name: string;
  description?: string | null;
  canEnroll: boolean;
  canTeach: boolean;
  canLead: boolean;
}

export interface Permission {
  id: string;
  name: string;
  displayName: string;
  resource: string;
  action: string;
}
