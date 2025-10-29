// hooks/use-purchase-order-permissions.ts
import { useUserPermissions } from "./use-user-permissions";

export function usePurchaseOrderPermissions() {
  const { 
    loading, 
    isAdmin, 
    isManager, 
    isRegularUser,
    isInventorySupport
  } = useUserPermissions();
  
  const purchaseOrderPermissions = {
    canView: isAdmin || isManager || isInventorySupport || isRegularUser,
    canCreate: isAdmin || isManager || isInventorySupport,
    canViewDetails: isAdmin || isManager || isInventorySupport,
    canUpdate: isAdmin || isManager || isInventorySupport,
    canCancel: isManager || isAdmin,
    canAddPayment: isAdmin || isManager || isInventorySupport,
    canDelete: isAdmin,
    canEdit: isAdmin || isManager || isInventorySupport,
  };

  return {
    purchaseOrderPermissions,
    loading,
    isAdmin,
    isManager, 
    isRegularUser,
    isInventorySupport
  };
}