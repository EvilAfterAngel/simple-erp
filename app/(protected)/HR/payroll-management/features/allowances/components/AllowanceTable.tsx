// payroll-management/features/allowances/components/AllowanceTable.tsx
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
import { Allowance } from "../types";

interface AllowanceTableProps {
    allowances: Allowance[];
    loading?: boolean;
    startIndex?: number;
    onView?: (allowance: Allowance) => void;
    onEdit?: (allowance: Allowance) => void;
    onDelete?: (allowance: Allowance) => void;
}

export function AllowanceTable({
    allowances,
    loading = false,
    startIndex = 0,
    onView,
    onEdit,
    onDelete,
}: AllowanceTableProps) {
    const columns = [
        {
            key: "index",
            header: "#",
            cell: (_item: Allowance, idx: number) => startIndex + idx + 1,
            className: "w-12",
        },
        {
            key: "name",
            header: "Name",
            cell: (item: Allowance) => item.name,
        },
        {
            key: "description",
            header: "Description",
            cell: (item: Allowance) => item.description || "-",
        },
        {
            key: "is_active",
            header: "Status",
            cell: (item: Allowance) => (
                <StatusBadge status={item.is_active ? "APPROVED" : "CANCELED"} />
            ),
        },
        {
            key: "audit",
            header: "Audit",
            cell: (item: Allowance) => (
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
            cell: (item: Allowance) => (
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
            data={allowances}
            columns={columns}
            keyExtractor={(item) => item.id.toString()}
            loading={loading}
            emptyMessage="No allowances found"
            onRowClick={onView}
        />
    );
}