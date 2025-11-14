// app/Inventory/returnorexchange/components/returns/ReturnStatusBadge.tsx
import { Badge } from "@/components/ui/badge";
import { PurchaseReturnStatus } from "../../types/PRtype";
import { HTMLAttributes } from "react";

interface ReturnStatusBadgeProps extends HTMLAttributes<HTMLDivElement> {
  status: PurchaseReturnStatus;
}

const statusConfig: Record<
  PurchaseReturnStatus,
  { variant: "default" | "secondary" | "destructive"; label: string }
> = {
  approved: { variant: "default", label: "Approved" },
  pending_claim: { variant: "secondary", label: "Pending Claim" },
  rejected: { variant: "destructive", label: "Rejected" },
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