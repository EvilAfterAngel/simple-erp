// payroll-management/core/components/StatusBadge.tsx
import { Badge } from "@/components/ui/badge";
import {
    CheckCircle,
    Clock,
    AlertCircle,
    XCircle,
    Ban,
    CheckCheck,
    Loader2
} from "lucide-react";

type StatusType =
    | 'PENDING'
    | 'GENERATED'
    | 'PAID'
    | 'CANCELED'
    | 'APPROVED'
    | 'REJECTED'
    | 'DRAFT'
    | 'SUBMITTED';

interface StatusBadgeProps {
    status: StatusType;
    className?: string;
    showIcon?: boolean;
}

const statusConfig: Record<StatusType, { icon: any; className: string; label: string }> = {
    PENDING: {
        icon: Clock,
        className: "bg-amber-50 text-amber-700 border-amber-200",
        label: "Pending"
    },
    GENERATED: {
        icon: CheckCircle,
        className: "bg-blue-50 text-blue-700 border-blue-200",
        label: "Generated"
    },
    PAID: {
        icon: CheckCheck,
        className: "bg-green-50 text-green-700 border-green-200",
        label: "Paid"
    },
    CANCELED: {
        icon: Ban,
        className: "bg-red-50 text-red-700 border-red-200",
        label: "Canceled"
    },
    APPROVED: {
        icon: CheckCircle,
        className: "bg-green-50 text-green-700 border-green-200",
        label: "Approved"
    },
    REJECTED: {
        icon: XCircle,
        className: "bg-red-50 text-red-700 border-red-200",
        label: "Rejected"
    },
    DRAFT: {
        icon: AlertCircle,
        className: "bg-gray-50 text-gray-700 border-gray-200",
        label: "Draft"
    },
    SUBMITTED: {
        icon: Clock,
        className: "bg-purple-50 text-purple-700 border-purple-200",
        label: "Submitted"
    }
};

export function StatusBadge({ status, className = "", showIcon = true }: StatusBadgeProps) {
    const config = statusConfig[status] || {
        icon: Clock,
        className: "bg-gray-50 text-gray-700 border-gray-200",
        label: status
    };

    const Icon = config.icon;

    return (
        <Badge variant="outline" className={`flex items-center gap-1 ${config.className} ${className}`}>
            {showIcon && <Icon className="h-3 w-3" />}
            {config.label}
        </Badge>
    );
}