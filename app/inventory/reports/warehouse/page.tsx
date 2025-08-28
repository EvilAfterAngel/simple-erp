'use client';

import React, { useState, useEffect } from 'react';
import * as Actions from '@/app/inventory/reports/actions/reports';
import * as T from '@/app/inventory/reports/types/ReportTypes';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { DateRange } from "react-day-picker"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

function WarehouseReportPage() {
    const [reports, setReports] = useState<T.WarehouseReport[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [params, setParams] = useState(new URLSearchParams(''));
    const [date, setDate] = React.useState<Date | undefined>(new Date());

    const columns = [
        {
            key: 'warehouse',
            label: 'Warehouse Name',
            render: (report: T.WarehouseReport) => report.warehouse.warehouse_name,
        },
        {
            key: 'total_products_in_stock',
            label: 'Total Products In Stock',
            render: (report: T.WarehouseReport) => report.total_products_in_stock.toString(),
        },
        {
            key: 'total_sold_from_warehouse',
            label: 'Total Sold',
            render: (report: T.WarehouseReport) => report.total_sold_from_warehouse.toString(),
        },
        {
            key: 'total_returned_to_warehouse',
            label: 'Total Returned',
            render: (report: T.WarehouseReport) => report.total_returned_to_warehouse.toString(),
        },
        {
            key: 'total_supplier_returned_from_warehouse',
            label: 'Total Supplier Returned',
            render: (report: T.WarehouseReport) => report.total_supplier_returned_from_warehouse.toString(),
        },
        {
            key: 'total_damaged_in_warehouse',
            label: 'Total Damaged',
            render: (report: T.WarehouseReport) => report.total_damaged_in_warehouse.toString(),
        },
        {
            key: 'report_date',
            label: 'Report Date',
            render: (report: T.WarehouseReport) => format(new Date(report.report_date), 'MMMM dd, yyyy'), // Changed date format here
        },
    ];

    useEffect(() => {
        async function loadReports() {
            setLoading(true);
            setError(null);

            try {
                const data = await Actions.getWarehouseReports(params);
                console.log("API Data:", data);
                setReports(data.results);
            } catch (e: any) {
                setError(e.message || 'Failed to load warehouse reports.');
            } finally {
                setLoading(false);
            }
        }

        loadReports();
    }, [params]);

    const handleSearch = (searchTerm: string) => {
        setSearch(searchTerm);
        if (searchTerm) {
            setParams(new URLSearchParams({ search: searchTerm }));
        } else {
            setParams(new URLSearchParams(''));
        }
    };

    const handleGenerateReport = async () => {
        setLoading(true);
        setError(null);

        if (!date) {
            toast.error("Please select a report date.", {
                description: 'You must choose a date to generate the report.',
            });
            setLoading(false);
            return;
        }

        const reportDate = format(date, 'yyyy-MM-dd');

        try {
            const result = await Actions.generateWarehouseReport(reportDate);
            if (result.success) {
                toast.success("Warehouse report generated successfully!", {
                    description: result.message,
                });
                setParams(new URLSearchParams(''));
            } else {
                toast.error("Failed to generate warehouse report.", {
                    description: result.message || 'An unexpected error occurred.',
                });
            }
        } catch (e: any) {
            toast.error("Failed to generate warehouse reports.", {
                description: e.message || 'An unexpected error occurred.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Warehouse Reports</h1>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <Input
                    type="text"
                    placeholder="Search by Warehouse Name or Date"
                    value={search}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="max-w-sm"
                />
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            className={cn(
                                "w-[280px] justify-start text-left font-normal",
                                !date && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {date ? (
                                format(date, "yyyy-MM-dd")
                            ) : (
                                <span>Pick a date</span>
                            )}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                        <Calendar
                            mode="single"
                            selected={date}
                            onSelect={setDate}
                            defaultMonth={date}

                        />
                    </PopoverContent>
                </Popover>
                <Button onClick={handleGenerateReport} disabled={loading}>
                    {loading ? (
                        <>
                            Generating...
                            <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                        </>
                    ) : (
                        'Generate Report'
                    )}
                </Button>
            </div>
            <Card className="rounded-md border">
                <CardHeader>
                    <CardTitle>Warehouse Report Data</CardTitle>
                    <CardDescription>
                        Here you can view and manage warehouse report data.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading && reports.length === 0 ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            <p>Loading Warehouse Reports...</p>
                        </div>
                    ) : error ? (
                        <div className="text-red-500">{error}</div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    {columns.map(column => (
                                        <TableHead key={column.key}>{column.label}</TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {reports.length > 0 ? (
                                    reports.map(report => (
                                        <TableRow key={report.id}>
                                            {columns.map(column => {
                                                //  Fixed error here
                                                return (
                                                    <TableCell key={column.key}>
                                                        {column.render ? column.render(report) : report[column.key as keyof T.WarehouseReport]?.toString() || ''}
                                                    </TableCell>
                                                );
                                            })}
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={columns.length} className="text-center">
                                            No reports found
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

export default WarehouseReportPage;