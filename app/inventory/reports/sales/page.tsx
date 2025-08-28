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

function SaleReportPage() {
    const [reports, setReports] = useState<T.SaleReport[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [params, setParams] = useState(new URLSearchParams(''));
    const [date, setDate] = React.useState<DateRange | undefined>({
        from: new Date(),
        to: new Date(),
    })

    const columns = [
        { key: 'start_date', label: 'Start Date' },
        { key: 'end_date', label: 'End Date' },
        { key: 'total_sales', label: 'Total Sales' },
        { key: 'total_returns', label: 'Total Returns' },
        { key: 'total_exchanges', label: 'Total Exchanges' },
        { key: 'total_payments', label: 'Total Payments' },
        { key: 'total_profit', label: 'Total Profit' },
        { key: 'generated_at', label: 'Generated At' },
    ];

    useEffect(() => {
        async function loadReports() {
            setLoading(true);
            setError(null);

            try {
                const data = await Actions.getSaleReports(params);
                console.log("API Data:", data);
                setReports(data.results);
            } catch (e: any) {
                setError(e.message || 'Failed to load sale reports.');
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

        if (!date?.from || !date?.to) {
            toast.error("Please select a start and end date.", {
                description: 'You must choose a date range to generate the report.',
            });
            setLoading(false);
            return;
        }

        const startDate = format(date.from, 'yyyy-MM-dd');
        const endDate = format(date.to, 'yyyy-MM-dd');

        try {
            const result = await Actions.generateSaleReport(startDate, endDate);
            if (result.success) {
                toast.success("Sale report generated successfully!", {
                    description: result.message,
                });
                // Optionally refresh the data
                setParams(new URLSearchParams('')); // Clear existing search params
            } else {
                toast.error("Failed to generate sale report.", {
                    description: result.message || 'An unexpected error occurred.',
                });
            }
        } catch (e: any) {
            toast.error("Failed to generate sale reports.", {
                description: e.message || 'An unexpected error occurred.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Sale Reports</h1>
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
                                !date && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {date?.from ? (
                                date.to ? (
                                    `${format(date.from, "yyyy-MM-dd")} - ${format(date.to, "yyyy-MM-dd")}`
                                ) : (
                                    format(date.from, "yyyy-MM-dd")
                                )
                            ) : (
                                <span>Pick a date</span>
                            )}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                        <Calendar
                            mode="range"
                            defaultMonth={date?.from}
                            selected={date}
                            onSelect={setDate}
                            numberOfMonths={2}
                            pagedNavigation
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
                    <CardTitle>Sale Report Data</CardTitle>
                    <CardDescription>
                        Here you can view and manage sale report data.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading && reports.length === 0 ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            <p>Loading Sale Reports...</p>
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
                                            {columns.map(column => (
                                                <TableCell key={column.key}>
                                                    {report[column.key as keyof T.SaleReport]}
                                                </TableCell>
                                            ))}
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

export default SaleReportPage;