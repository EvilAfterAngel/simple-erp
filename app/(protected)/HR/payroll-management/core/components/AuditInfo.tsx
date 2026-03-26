// payroll-management/core/components/AuditInfo.tsx
import { User, Calendar } from "lucide-react";
import { format } from "date-fns";

interface AuditInfoProps {
    createdBy?: string;
    updatedBy?: string;
    createdAt?: string;
    updatedAt?: string;
    className?: string;
}

export function AuditInfo({
    createdBy,
    updatedBy,
    createdAt,
    updatedAt,
    className = ""
}: AuditInfoProps) {
    return (
        <div className={`text-xs text-muted-foreground space-y-1 ${className}`}>
            {createdBy && (
                <div className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    <span>Created by {createdBy}</span>
                    {createdAt && (
                        <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 ml-1" />
                            {format(new Date(createdAt), "MMM d, yyyy")}
                        </span>
                    )}
                </div>
            )}
            {updatedBy && updatedBy !== createdBy && (
                <div className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    <span>Updated by {updatedBy}</span>
                    {updatedAt && (
                        <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 ml-1" />
                            {format(new Date(updatedAt), "MMM d, yyyy")}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}