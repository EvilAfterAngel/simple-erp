// hooks/use-customer-permissions.ts
import { useUserPermissions } from "./use-user-permissions";

export function useCustomerPermissions() {
  const { 
    loading, 
    isAdmin, 
    isManager, 
    isRegularUser, 
    isSaleSupport 
  } = useUserPermissions();
  
  // Define customer-specific permissions based on user role.
  // You can customize these rules as needed.
  const customerPermissions = {
    canView: isAdmin || isManager || isRegularUser || isSaleSupport, // All can view list
    canCreate: isAdmin || isManager || isSaleSupport, // Admin, Manager, Sale Support can create
    canEdit: isAdmin || isManager, // Only Admin and Manager can edit
    canDelete: isAdmin, // For consistency and safety, let's make only Admins able to delete
    canViewDetails: isAdmin || isManager || isSaleSupport, // Admin, Manager, Sale Support can view [id] page
  };

  return {
    customerPermissions,
    loading,
    isAdmin,
    isManager, 
    isRegularUser,
    isSaleSupport
  };
}