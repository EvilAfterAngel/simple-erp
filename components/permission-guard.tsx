// components/permission-guard.tsx
'use client';

import { ReactNode } from 'react';

interface Permissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails?: boolean;
  canCancel?: boolean;
}

interface PermissionGuardProps {
  permissions: Permissions;
  action: 'view' | 'edit' | 'delete' | 'create' | 'view_details' | 'cancel';
  children: ReactNode;
  fallback?: ReactNode;
}

export function PermissionGuard({ 
  permissions, 
  action, 
  children, 
  fallback = null 
}: PermissionGuardProps) {
  const hasPermission = 
    (action === 'view' && permissions.canView) ||
    (action === 'edit' && permissions.canEdit) ||
    (action === 'delete' && permissions.canDelete) ||
    (action === 'create' && permissions.canCreate) ||
    (action === 'cancel' && permissions.canCancel) ||
    (action === 'view_details' && (permissions.canViewDetails !== undefined ? permissions.canViewDetails : permissions.canView));

  return hasPermission ? <>{children}</> : <>{fallback}</>;
}