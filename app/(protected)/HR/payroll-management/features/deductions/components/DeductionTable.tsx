// payroll-management/features/deductions/components/DeductionTable.tsx
"use client";

import { DataTable } from "@/app/(protected)/HR/payroll-management/core/components/DataTable";
import { StatusBadge } from "@/app/(protected)/HR/payroll-management/core/components/StatusBadge";
import { AuditInfo } from "@/app/(protected)/HR/payroll-management/core/components/AuditInfo";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Edit, Trash2 } from "lucide-react";
import { Deduction } from "../types";

interface DeductionTableProps {
    deductions: Deduction[];
    loading?: boolean;
    startIndex?: number;
    onView?: (deduction: Deduction) => void;
    onEdit?: (deduction: Deduction) => void;
    onDelete?: (deduction: Deduction) => void;
}

export function DeductionTable({
    deductions,
    loading = false,
    startIndex = 0,
    onView,
    onEdit,
    onDelete,
}: DeductionTableProps) {
    const columns = [
        {
            key: "index",
            header: "#",
            cell: (_item: Deduction, idx: number) => startIndex + idx + 1,
            className: "w-12",
        },
        {
            key: "name",
            header: "Name",
            cell: (item: Deduction) => item.name,
        },
        {
            key: "description",
            header: "Description",
            cell: (item: Deduction) => item.description || "-",
        },
        {
            key: "is_active",
            header: "Status",
            cell: (item: Deduction) => (
                <StatusBadge status={item.is_active ? "APPROVED" : "CANCELED"} />
            ),
        },
        {
            key: "audit",
            header: "Audit",
            cell: (item: Deduction) => (
                <AuditInfo
                    createdBy={item.created_by}
                    updatedBy={item.updated_by}
                    createdAt={item.created_at}
                    updatedAt={item.updated_at}
                />
            ),
            className: "hidden lg:table-cell",
        },
        {
            key: "actions",
            header: "Actions",
            cell: (item: Deduction) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        {onView && (
                            <DropdownMenuItem onClick={() => onView(item)}>
                                View Details
                            </DropdownMenuItem>
                        )}
                        {onEdit && (
                            <DropdownMenuItem onClick={() => onEdit(item)}>
                                <Edit className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {onDelete && (
                            <DropdownMenuItem
                                onClick={() => onDelete(item)}
                                className="text-red-600"
                            >
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
            className: "text-right",
        },
    ];

    return (
        <DataTable
            data={deductions}
            columns={columns}
            keyExtractor={(item) => item.id.toString()}
            loading={loading}
            emptyMessage="No deductions found"
            onRowClick={onView}
        />
    );
}