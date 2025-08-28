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
import { CalendarIcon, Loader2 } from "lucide-react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { formatDate, formatCurrency } from '@/lib/utils/utils';


interface DatePickerWithPresetsProps {
    onDateChange: (date: Date | undefined) => void;
    startDate?: Date | undefined;
}

const DatePickerWithPresets: React.FC<DatePickerWithPresetsProps> = ({ onDateChange, startDate }) => {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    variant={"outline"}
                    className={cn(
                        "w-[280px] justify-start text-left font-normal",
                        !startDate && "text-muted-foreground"
                    )}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? formatDate(startDate?.toISOString() || '') : <span>Pick a date</span>}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
                <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(date) => {
                        onDateChange(date);
                    }}
                    initialFocus
                />
            </PopoverContent>
        </Popover>
    );
};


function FinancialReportsPage() {
    const [reports, setReports] = useState<T.FinancialReport[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [params, setParams] = useState(new URLSearchParams(''));
    const [startDate, setStartDate] = useState<Date | undefined>(undefined);
    const [endDate, setEndDate] = useState<Date | undefined>(undefined);

    const columns = [
        { key: 'start_date', label: 'Start Date' },
        { key: 'end_date', label: 'End Date' },
        { key: 'total_sales_revenue', label: 'Total Sales Revenue' },
        { key: 'total_purchase_cost', label: 'Total Purchase Cost' },
        { key: 'total_supplier_payments_made', label: 'Total Supplier Payments' },
        { key: 'total_customer_payments_received', label: 'Total Customer Payments' },
        { key: 'generated_at', label: 'Generated At' },
    ];

    useEffect(() => {
        async function loadReports() {
            setLoading(true);
            setError(null);

            try {
                const data = await Actions.getFinancialReports(params);
                console.log("API Data:", data);
                setReports(data?.results || []);
            } catch (e: any) {
                setError(e.message || 'Failed to load financial reports.');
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

        if (!startDate || !endDate) {
            toast.error("Please select both start and end dates.");
            setLoading(false);
            return;
        }

        try {
            const formattedStartDate = startDate.toISOString().slice(0, 10);
            const formattedEndDate = endDate.toISOString().slice(0, 10);

            const result = await Actions.generateFinancialReportWithData(formattedStartDate, formattedEndDate);
            if (result.success) {
                toast.success("Financial report generated successfully!", {
                    description: result.message,
                });
                setParams(new URLSearchParams(''));
            } else {
                toast.error("Failed to generate financial report.", {
                    description: result.message || 'An unexpected error occurred.',
                });
            }
        } catch (e: any) {
            toast.error("Failed to generate financial report.", {
                description: e.message || 'An unexpected error occurred.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Financial Reports</h1>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <Input
                    type="text"
                    placeholder="Search"
                    value={search}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="max-w-sm"
                />

                <div className="flex items-center space-x-4">
                    <div className="flex flex-col items-center"> {/* Flex column added here */}
                        <p className="text-center mb-1">Start Date</p> {/* Label on top */}
                        <DatePickerWithPresets
                            onDateChange={(date) => setStartDate(date)}
                            startDate={startDate}
                        />
                    </div>
                    <div className="flex flex-col items-center"> {/* Flex column added here */}
                        <p className="text-center mb-1">End Date</p> {/* Label on top */}
                        <DatePickerWithPresets
                            onDateChange={(date) => setEndDate(date)}
                            startDate={endDate}
                        />
                    </div>
                </div>


                <Button onClick={handleGenerateReport} disabled={loading || !startDate || !endDate}>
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
                    <CardTitle>Financial Report Data</CardTitle>
                    <CardDescription>
                        Here you can view and manage financial report data.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading && (!reports || reports.length === 0) ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            <p>Loading Financial Reports...</p>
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
                                {reports && reports.length > 0 ? (
                                    reports.map(report => (
                                        <TableRow key={report.id}>
                                            {columns.map(column => {
                                                let value = report[column.key as keyof T.FinancialReport];

                                                if (column.key === 'total_sales_revenue' || column.key === 'total_purchase_cost' || column.key === 'total_supplier_payments_made' || column.key === 'total_customer_payments_received') {
                                                    return <TableCell key={column.key}>{formatCurrency(String(value))}</TableCell>;
                                                } else if (column.key === 'start_date' || column.key === 'end_date' || column.key === 'generated_at') {
                                                    return <TableCell key={column.key}>{formatDate(String(value))}</TableCell>;
                                                } else {
                                                    return <TableCell key={column.key}>{String(value)}</TableCell>;
                                                }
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

export default FinancialReportsPage;