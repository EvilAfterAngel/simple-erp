// Projects/core/components/StatusBadge.tsx
"use client";

import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS_BADGE_CONFIG, REQUISITION_STATUS_BADGE_CONFIG } from "../constants";
import {
    Clock,
    CheckCircle,
    CheckCheck,
    Ban,
    AlertCircle,
    XCircle,
} from "lucide-react";

const iconMap: Record<string, any> = {
    Clock,
    CheckCircle,
    CheckCheck,
    Ban,
    AlertCircle,
    XCircle,
};

interface StatusBadgeProps {
    status: string;
    type?: "project" | "requisition" | "entry";
    className?: string;
}

export function StatusBadge({ status, type = "project", className = "" }: StatusBadgeProps) {
    // Select the appropriate config based on type
    const config = type === "project"
        ? PROJECT_STATUS_BADGE_CONFIG[status as keyof typeof PROJECT_STATUS_BADGE_CONFIG]
        : REQUISITION_STATUS_BADGE_CONFIG[status as keyof typeof REQUISITION_STATUS_BADGE_CONFIG];

    // Fallback if status not found
    if (!config) {
        return (
            <Badge variant="secondary" className={`flex items-center gap-1 ${className}`}>
                <AlertCircle className="h-3 w-3" />
                {status}
            </Badge>
        );
    }

    const Icon = iconMap[config.icon] || AlertCircle;

    let displayLabel = status;
    if (type === "requisition") {
        if (status === "APPROVED") displayLabel = "Approved";
        else if (status === "PENDING") displayLabel = "Pending";
        else if (status === "REJECTED") displayLabel = "Rejected";
        else if (status === "DISBURSED") displayLabel = "Disbursed";
    } else if (type === "project") {
        if (status === "PENDING") displayLabel = "Pending Approval";
        else if (status === "APPROVED") displayLabel = "Approved";
        else if (status === "COMPLETED") displayLabel = "Completed";
        else if (status === "DELETED") displayLabel = "Deleted";
    }

    return (
        <Badge variant={config.variant} className={`flex items-center gap-1 ${config.className} ${className}`}>
            <Icon className="h-3 w-3" />
            {displayLabel}
        </Badge>
    );
}