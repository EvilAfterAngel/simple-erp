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
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils/utils';

function PurchaseReportPage() {
    const [reports, setReports] = useState<T.PurchaseReport[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [params, setParams] = useState(new URLSearchParams(''));
    const [dateRange, setDateRange] = React.useState<DateRange | undefined>({
        from: new Date(),
        to: new Date(),
    });
    const formattedDateRange = `${dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : 'yyyy-MM-dd'} - ${dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : 'yyyy-MM-dd'}`

    const columns = [
    {
        key: 'start_date',
        label: 'Start Date',
        // Use your custom function for display
        render: (report: T.PurchaseReport) => formatDate(report.start_date),
    },
    {
        key: 'end_date',
        label: 'End Date',
        render: (report: T.PurchaseReport) => formatDate(report.end_date),
    },
    {
        key: 'total_purchases_amount',
        label: 'Total Purchases Amount',
        // Use your currency formatter too!
        render: (report: T.PurchaseReport) => formatCurrency(report.total_purchases_amount),
    },
    {
        key: 'total_amount_paid',
        label: 'Total Amount Paid',
        render: (report: T.PurchaseReport) => formatCurrency(report.total_amount_paid),
    },
    {
        key: 'total_amount_due',
        label: 'Total Amount Due',
        render: (report: T.PurchaseReport) => formatCurrency(report.total_amount_due),
    },
    // ... other columns ...
    {
        key: 'generated_at',
        label: 'Generated At',
        // Use the datetime formatter for a timestamp
        render: (report: T.PurchaseReport) => formatDateTime(report.generated_at),
    },
];

    useEffect(() => {
        async function loadReports() {
            setLoading(true);
            setError(null);

            try {
                const data = await Actions.getPurchaseReports(params);
                console.log("API Data:", data);
                setReports(data.results);
            } catch (e: any) {
                setError(e.message || 'Failed to load purchase reports.');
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

        if (!dateRange?.from || !dateRange?.to) {
            toast.error("Please select a date range.", {
                description: 'You must choose a start and end date to generate the report.',
            });
            setLoading(false);
            return;
        }

        const startDate = format(dateRange.from, 'yyyy-MM-dd');
        const endDate = format(dateRange.to, 'yyyy-MM-dd');

        try {
            const result = await Actions.generatePurchaseReport(startDate, endDate);
            if (result.success) {
                toast.success("Purchase report generated successfully!", {
                    description: result.message,
                });
                setParams(new URLSearchParams(''));
            } else {
                toast.error("Failed to generate purchase report.", {
                    description: result.message || 'An unexpected error occurred.',
                });
            }
        } catch (e: any) {
            toast.error("Failed to generate purchase reports.", {
                description: e.message || 'An unexpected error occurred.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Purchase Reports</h1>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <Input
                    type="text"
                    placeholder="Search by Date"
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
                                !dateRange?.from ? "text-muted-foreground" : ""
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateRange?.from && dateRange.to ? (
                                formattedDateRange
                            ) : (
                                <span>Pick a date range</span>
                            )}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                        <Calendar
                            mode="range"
                            defaultMonth={dateRange?.from}
                            selected={dateRange}
                            onSelect={setDateRange}
                            numberOfMonths={2}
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
                    <CardTitle>Purchase Report Data</CardTitle>
                    <CardDescription>
                        Here you can view and manage purchase report data.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading && reports.length === 0 ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            <p>Loading Purchase Reports...</p>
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
                                                        {column.render ? column.render(report) : report[column.key as keyof T.PurchaseReport]?.toString() || ''}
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

export default PurchaseReportPage;