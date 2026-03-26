// Projects/features/requisitions/components/RequisitionCard.tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Calendar,
    CheckCircle,
    Clock,
    Ban,
    Edit,
    Eye,
    MoreHorizontal,
    User,
    Wallet,
    FileText,
    Loader2,
    CheckCheck,
    XCircle,
} from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";
import { StatusBadge } from "../../../core/components/StatusBadge";
import { BudgetRequisition } from "../../../types/requisition-types";

interface SimpleRequisition {
    id: number;
    title: string;
    project_name: string;
    project_id: number;
    requested_amount: number;
    status: string;
    requested_by: string;
    created_at: string;
}

interface RequisitionCardProps {
    requisition: SimpleRequisition;
    index: number;
    startIndex: number;
    onView: (id: number) => void;
    onEdit: (id: number) => void;
    onApprove: (id: number) => void;
    onReject: (id: number) => void;
    onDisburse: (id: number) => void;
    actionId: number | null;
    can: (permission: string) => boolean;
}

export function RequisitionCard({
    requisition,
    index,
    startIndex,
    onView,
    onEdit,
    onApprove,
    onReject,
    onDisburse,
    actionId,
    can,
}: RequisitionCardProps) {
    const isActionLoading = actionId === requisition.id;

    const getStatusActions = () => {
        switch (requisition.status) {
            case "PENDING":
                return (
                    <>
                        {can("approve") && (
                            <DropdownMenuItem
                                onClick={(e) => { e.stopPropagation(); onApprove(requisition.id); }}
                                disabled={isActionLoading}
                                className="text-green-600"
                            >
                                {isActionLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <CheckCircle className="mr-2 h-4 w-4" />
                                )}
                                Approve
                            </DropdownMenuItem>
                        )}
                        {can("reject") && (
                            <DropdownMenuItem
                                onClick={(e) => { e.stopPropagation(); onReject(requisition.id); }}
                                disabled={isActionLoading}
                                className="text-red-600"
                            >
                                {isActionLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <XCircle className="mr-2 h-4 w-4" />
                                )}
                                Reject
                            </DropdownMenuItem>
                        )}
                    </>
                );
            case "APPROVED":
                return can("disburse") ? (
                    <DropdownMenuItem
                        onClick={(e) => { e.stopPropagation(); onDisburse(requisition.id); }}
                        disabled={isActionLoading}
                        className="text-blue-600"
                    >
                        {isActionLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <CheckCheck className="mr-2 h-4 w-4" />
                        )}
                        Mark Disbursed
                    </DropdownMenuItem>
                ) : null;
            default:
                return null;
        }
    };

    return (
        <Card
            className="mb-3 cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => onView(requisition.id)}
        >
            <CardContent className="p-4">
                {/* Header with index and actions */}
                <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-mono">
                            #{startIndex + index + 1}
                        </span>
                        <StatusBadge status={requisition.status} type="requisition" />
                    </div>

                    {/* Actions Dropdown */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button
                                variant="ghost"
                                className="h-8 w-8 p-0"
                                disabled={isActionLoading}
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onView(requisition.id); }}>
                                <Eye className="mr-2 h-4 w-4" /> View Details
                            </DropdownMenuItem>

                            {requisition.status === "PENDING" && can("edit") && (
                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(requisition.id); }}>
                                    <Edit className="mr-2 h-4 w-4" /> Edit
                                </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />

                            {getStatusActions()}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Requisition Info */}
                <div className="flex items-start gap-3 mb-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base truncate">{requisition.title}</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                            Project: {requisition.project_name}
                        </p>
                    </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3 mt-3 text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <User className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="truncate text-xs">{requisition.requested_by}</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <Wallet className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="font-mono text-xs font-medium">
                            {formatCurrency(requisition.requested_amount)}
                        </span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="text-xs">{formatDateTime(requisition.created_at)}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}