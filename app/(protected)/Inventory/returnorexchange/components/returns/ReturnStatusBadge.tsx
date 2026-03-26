// app\(protected)\Inventory\returnorexchange\components\returns\ReturnStatusBadge.tsx
import { Badge } from "@/components/ui/badge";
import { PurchaseReturnStatus } from "../../types/PRtype";
import { HTMLAttributes } from "react";

interface ReturnStatusBadgeProps extends HTMLAttributes<HTMLDivElement> {
  status: PurchaseReturnStatus;
}

const statusConfig: Record<
  PurchaseReturnStatus,
  { variant: "default" | "secondary" | "destructive" | "outline"; label: string }
> = {
  [PurchaseReturnStatus.APPROVED]: { variant: "default", label: "Approved" },
  [PurchaseReturnStatus.PENDING_CLAIM]: { variant: "secondary", label: "Pending Claim" },
  [PurchaseReturnStatus.REJECTED]: { variant: "destructive", label: "Rejected" },
  [PurchaseReturnStatus.PROCESSED]: { variant: "outline", label: "Refund Processed" }, // ADD THIS
};

export default function ReturnStatusBadge({
  status,
  ...props
}: ReturnStatusBadgeProps) {
  const config = statusConfig[status] || {
    variant: "secondary",
    label: "Unknown",
  };

  return (
    <Badge variant={config.variant} {...props}>
      {config.label}
    </Badge>
  );
}