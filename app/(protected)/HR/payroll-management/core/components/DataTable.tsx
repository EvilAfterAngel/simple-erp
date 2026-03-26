// payroll-management/core/components/DataTable.tsx
"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

interface Column<T> {
    key: keyof T | string;
    header: string;
    cell?: (item: T, index: number) => React.ReactNode;
    className?: string;
    sortable?: boolean;
}

interface DataTableProps<T> {
    data: T[];
    columns: Column<T>[];
    keyExtractor: (item: T, index: number) => string | number;
    onRowClick?: (item: T, index: number) => void;
    emptyMessage?: string;
    loading?: boolean;
    loadingRows?: number;
    className?: string;
}

export function DataTable<T>({
    data,
    columns,
    keyExtractor,
    onRowClick,
    emptyMessage = "No data found",
    loading = false,
    loadingRows = 5,
    className = ""
}: DataTableProps<T>) {
    if (loading) {
        return (
            <div className={`space-y-3 ${className}`}>
                {Array.from({ length: loadingRows }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                        {columns.map((col, j) => (
                            <Skeleton key={j} className="h-4 flex-1" />
                        ))}
                    </div>
                ))}
            </div>
        );
    }

    if (data.length === 0) {
        return (
            <div className={`text-center py-8 text-muted-foreground ${className}`}>
                {emptyMessage}
            </div>
        );
    }

    return (
        <div className={`overflow-x-auto ${className}`}>
            <Table>
                <TableHeader>
                    <TableRow>
                        {columns.map((column) => (
                            <TableHead key={column.key as string} className={column.className}>
                                {column.header}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map((item, index) => (
                        <TableRow
                            key={keyExtractor(item, index)}
                            className={onRowClick ? "cursor-pointer hover:bg-muted/50" : ""}
                            onClick={() => onRowClick?.(item, index)}
                        >
                            {columns.map((column) => (
                                <TableCell key={column.key as string} className={column.className}>
                                    {column.cell ? column.cell(item, index) : (item[column.key as keyof T] as React.ReactNode)}
                                </TableCell>
                            ))}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}