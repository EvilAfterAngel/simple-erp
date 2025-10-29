// hooks/use-invoice-permissions.ts
import { useUserPermissions } from "./use-user-permissions";

export function useInvoicePermissions() {
  const { 
    loading, 
    isAdmin, 
    isManager, 
    isRegularUser, 
    isSaleSupport 
  } = useUserPermissions();
  
  const invoicePermissions = {
    canView: isAdmin || isManager || isSaleSupport || isRegularUser,
    canCreate: isAdmin || isManager || isSaleSupport,
    canViewDetails: isAdmin || isManager || isSaleSupport,
    canCancel: isManager || isAdmin,
    canDelete: isAdmin,
    canEdit: false, 
  };

  return {
    invoicePermissions,
    loading,
    isAdmin,
    isManager, 
    isRegularUser,
    isSaleSupport
  };
}