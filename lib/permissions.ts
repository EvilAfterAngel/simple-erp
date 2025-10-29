export type UserRole = 'Admin' | 'Manager' | 'User' | 'Sale Support';

export interface UserData {
  id: number;
  username: string;
  email: string;
  groups: { id: number; name: string }[];
  department?: { department_name: string };
}

export interface Permissions {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canCreate: boolean;
}

export const getUserRoles = (user: UserData | null): UserRole[] => {
  if (!user) return ['User'];
  
  const groupRoles = user.groups?.map(group => group.name as UserRole) || [];
  const departmentRole = user.department?.department_name === "Sale Support" ? ['Sale Support'] : [];
  
  return [...groupRoles, ...departmentRole];
};

export const getPermissions = (user: UserData | null): Permissions => {
  const roles = getUserRoles(user);
  const isAdmin = roles.includes('Admin');
  const isManager = roles.includes('Manager');
  const isSaleSupport = roles.includes('Sale Support');
  
  return {
    canView: isAdmin || isManager || !isSaleSupport,
    canEdit: isAdmin || isManager,
    canDelete: isAdmin,
    canCreate: isAdmin || isManager || !isSaleSupport,
  };
};

export const getCustomerPermissions = (user: UserData | null) => {
  const basePermissions = getPermissions(user);
  const roles = getUserRoles(user);
  const isSaleSupport = roles.includes('Sale Support');
  
  return {
    ...basePermissions,
    canView: true,
    canCreate: !isSaleSupport,
    canEdit: basePermissions.canEdit && !isSaleSupport,
    canDelete: basePermissions.canDelete && !isSaleSupport,
  };
};