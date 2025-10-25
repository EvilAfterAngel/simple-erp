// app\pos\SOCLexchange\components\returns\ReturnStatusBadge.tsx
import { Badge } from "@/components/ui/badge";
import { SaleReturnStatus, RefundMethod } from "../../types/PRtype";
import { HTMLAttributes } from "react";

interface ReturnStatusBadgeProps extends HTMLAttributes<HTMLDivElement> {
  status: SaleReturnStatus;
  refundMethod?: RefundMethod;
  showRefundMethod?: boolean;
}

const statusConfig: Record<
  SaleReturnStatus,
  { 
    variant: "default" | "secondary" | "destructive" | "outline"; 
    label: string;
    className?: string;
  }
> = {
  pending_approval: { 
    variant: "secondary", 
    label: "Pending Approval",
    className: "bg-yellow-100 text-yellow-800 border-yellow-200"
  },
  approved: { 
    variant: "outline", 
    label: "Approved",
    className: "bg-blue-100 text-blue-800 border-blue-200"
  },
  rejected: { 
    variant: "destructive", 
    label: "Rejected",
    className: "bg-red-100 text-red-800 border-red-200"
  },
  processed: { 
    variant: "default", 
    label: "Processed",
    className: "bg-green-100 text-green-800 border-green-200"
  },
};

const refundMethodConfig: Record<
  RefundMethod,
  { 
    variant: "outline" | "secondary"; 
    label: string; 
    description: string;
    className?: string;
  }
> = {
  original: { 
    variant: "outline", 
    label: "Original", 
    description: "Refund via original payment method",
    className: "bg-purple-100 text-purple-800 border-purple-200"
  },
  cash: { 
    variant: "outline", 
    label: "Cash", 
    description: "Cash refund",
    className: "bg-green-100 text-green-800 border-green-200"
  },
  credit: { 
    variant: "outline", 
    label: "Credit", 
    description: "Store credit",
    className: "bg-blue-100 text-blue-800 border-blue-200"
  },
  adjust_due: { 
    variant: "outline", 
    label: "Adjust Due", 
    description: "Adjust against due amount",
    className: "bg-orange-100 text-orange-800 border-orange-200"
  },
};

export default function ReturnStatusBadge({ 
  status, 
  refundMethod, 
  showRefundMethod = false,
  className,
  ...props 
}: ReturnStatusBadgeProps) {
  const statusConfigItem = statusConfig[status] || { variant: "secondary", label: "Unknown" };
  const refundMethodConfigItem = refundMethod ? refundMethodConfig[refundMethod] : null;

  return (
    <div className={`flex flex-col gap-1 ${className}`} {...props}>
      <Badge 
        variant={statusConfigItem.variant} 
        className={statusConfigItem.className}
      >
        {statusConfigItem.label}
      </Badge>
      
      {showRefundMethod && refundMethodConfigItem && (
        <Badge 
          variant={refundMethodConfigItem.variant} 
          className={`text-xs ${refundMethodConfigItem.className}`}
          title={refundMethodConfigItem.description}
        >
          {refundMethodConfigItem.label}
        </Badge>
      )}
    </div>
  );
}

// Alternative component if you prefer a more compact version
export function CompactReturnStatusBadge({ 
  status, 
  refundMethod, 
  className,
  ...props 
}: ReturnStatusBadgeProps) {
  const statusConfigItem = statusConfig[status] || { variant: "secondary", label: "Unknown" };
  const refundMethodConfigItem = refundMethod ? refundMethodConfig[refundMethod] : null;

  return (
    <div className={`flex items-center gap-2 ${className}`} {...props}>
      <Badge 
        variant={statusConfigItem.variant} 
        className={statusConfigItem.className}
      >
        {statusConfigItem.label}
      </Badge>
      
      {refundMethodConfigItem && (
        <Badge 
          variant={refundMethodConfigItem.variant} 
          className={`text-xs ${refundMethodConfigItem.className}`}
          title={refundMethodConfigItem.description}
        >
          {refundMethodConfigItem.label}
        </Badge>
      )}
    </div>
  );
}

// Simple version that only shows status (backward compatible)
export function SimpleReturnStatusBadge({ 
  status, 
  className,
  ...props 
}: ReturnStatusBadgeProps) {
  const config = statusConfig[status] || { variant: "secondary", label: "Unknown" };
  return (
    <Badge 
      variant={config.variant} 
      className={`${config.className} ${className}`}
      {...props}
    >
      {config.label}
    </Badge>
  );
}

// New: Inline version for tables and tight spaces
export function InlineReturnStatusBadge({ 
  status, 
  refundMethod,
  className,
  ...props 
}: ReturnStatusBadgeProps) {
  const statusConfigItem = statusConfig[status] || { variant: "secondary", label: "Unknown" };
  const refundMethodConfigItem = refundMethod ? refundMethodConfig[refundMethod] : null;

  return (
    <div className={`flex items-center gap-1 ${className}`} {...props}>
      <Badge 
        variant={statusConfigItem.variant} 
        className={`text-xs ${statusConfigItem.className}`}
      >
        {statusConfigItem.label}
      </Badge>
      
      {refundMethodConfigItem && (
        <Badge 
          variant={refundMethodConfigItem.variant} 
          className={`text-xs ${refundMethodConfigItem.className}`}
          title={refundMethodConfigItem.description}
        >
          {refundMethodConfigItem.label}
        </Badge>
      )}
    </div>
  );
}