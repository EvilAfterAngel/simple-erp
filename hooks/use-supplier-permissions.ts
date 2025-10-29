// hooks/use-supplier-permissions.ts
import { useUserPermissions } from "./use-user-permissions";

export function useSupplierPermissions() {
  const { 
    loading, 
    isAdmin, 
    isManager, 
    isRegularUser, 
    isSaleSupport 
  } = useUserPermissions();
  
  const supplierPermissions = {
    canView: isAdmin || isManager || isRegularUser || isSaleSupport,
    canCreate: isAdmin || isManager || isSaleSupport || isRegularUser, 
    canEdit: isAdmin || isManager,
    
    // --- CHANGE THIS LINE ---
    // The rule now states that ONLY an Admin can delete.
    canDelete: isAdmin, 
    // --- END OF CHANGE ---

    canViewDetails: isAdmin || isManager || isSaleSupport, 
  };

  return {
    supplierPermissions,
    loading,
    isAdmin,
    isManager, 
    isRegularUser,
    isSaleSupport
  };
}