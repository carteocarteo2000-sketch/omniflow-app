import type { MemberRole } from '@/types/database';

export type Permission =
  | 'conversations:read'
  | 'conversations:reply'
  | 'conversations:assign'
  | 'contacts:manage'
  | 'channels:manage'
  | 'members:manage'
  | 'billing:manage'
  | 'settings:manage'
  | 'analytics:view';

const ROLE_PERMISSIONS: Record<MemberRole, readonly Permission[]> = {
  owner: [
    'conversations:read',
    'conversations:reply',
    'conversations:assign',
    'contacts:manage',
    'channels:manage',
    'members:manage',
    'billing:manage',
    'settings:manage',
    'analytics:view',
  ],
  admin: [
    'conversations:read',
    'conversations:reply',
    'conversations:assign',
    'contacts:manage',
    'channels:manage',
    'members:manage',
    'analytics:view',
  ],
  agent: [
    'conversations:read',
    'conversations:reply',
    'contacts:manage',
  ],
};

export function hasPermission(role: MemberRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function isAdminOrOwner(role: MemberRole): boolean {
  return role === 'owner' || role === 'admin';
}
