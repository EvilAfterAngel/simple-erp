'use client';

import React, { useState, useEffect, useCallback } from 'react';
import * as Actions from '@/app/(protected)/Inventory/reports/actions/reports';
import * as T from '@/app/(protected)/Inventory/reports/types/ReportTypes';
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
import { CalendarIcon, Loader2, Search } from "lucide-react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
    CardFooter,
} from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import { formatDateTime, formatCurrency } from '@/lib/utils/utils';
import { useDebounce } from "use-debounce";

const ITEMS_PER_PAGE = 10;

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
                    {startDate ? formatDateTime(startDate?.toISOString() || '') : <span>Pick a date</span>}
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
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [debouncedSearch] = useDebounce(search, 300);
    const [startDate, setStartDate] = useState<Date | undefined>(undefined);
    const [endDate, setEndDate] = useState<Date | undefined>(undefined);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    const columns = [
        { key: 'start_date', label: 'Start Date' },
        { key: 'end_date', label: 'End Date' },
        { key: 'total_sales_revenue', label: 'Total Sales Revenue' },
        { key: 'total_purchase_cost', label: 'Total Purchase Cost' },
        { key: 'total_supplier_payments_made', label: 'Total Supplier Payments' },
        { key: 'total_customer_payments_received', label: 'Total Customer Payments' },
        { key: 'generated_at', label: 'Generated At' },
    ];

    const fetchReports = useCallback(async (page: number, searchTerm: string) => {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams({
            page: String(page),
            page_size: String(ITEMS_PER_PAGE),
        });
        if (searchTerm) {
            params.set('search', searchTerm);
        }

        try {
            const data = await Actions.getFinancialReports(params);
            setReports(data?.results || []);
            setTotalCount(data?.count || 0);
            setTotalPages(Math.ceil((data?.count || 0) / ITEMS_PER_PAGE));
        } catch (e: any) {
            setError(e.message || 'Failed to load financial reports.');
            toast.error('Failed to load financial reports.', { description: e.message });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchReports(currentPage, debouncedSearch);
    }, [currentPage, debouncedSearch, fetchReports]);

    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, [debouncedSearch]);


    const handleGenerateReport = async () => {
        setGenerating(true);
        setError(null);

        if (!startDate || !endDate) {
            toast.error("Please select both start and end dates.");
            setGenerating(false);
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
                if (currentPage === 1) {
                    fetchReports(1, debouncedSearch);
                } else {
                    setCurrentPage(1);
                }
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
            setGenerating(false);
        }
    };

    const handlePreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1);
        }
    };

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(prev => prev + 1);
        }
    };

    const handlePageClick = (page: number) => {
        setCurrentPage(page);
    };

    const generatePageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            pages.push(1);

            let start = Math.max(2, currentPage - 1);
            let end = Math.min(totalPages - 1, currentPage + 1);

            if (currentPage <= 2) {
                end = 4;
            }

            if (currentPage >= totalPages - 1) {
                start = totalPages - 3;
            }

            if (start > 2) {
                pages.push('...');
            }

            for (let i = start; i <= end; i++) {
                pages.push(i);
            }

            if (end < totalPages - 1) {
                pages.push('...');
            }

            if (totalPages > 1) {
                pages.push(totalPages);
            }
        }

        return pages;
    };


    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Financial Reports</h1>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="text"
                        placeholder="Search reports..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px]"
                    />
                </div>


                <div className="flex items-center space-x-4">
                    <div className="flex flex-col items-center">
                        <p className="text-center mb-1 text-sm font-medium">Start Date</p>
                        <DatePickerWithPresets
                            onDateChange={(date) => setStartDate(date)}
                            startDate={startDate}
                        />
                    </div>
                    <div className="flex flex-col items-center">
                        <p className="text-center mb-1 text-sm font-medium">End Date</p>
                        <DatePickerWithPresets
                            onDateChange={(date) => setEndDate(date)}
                            startDate={endDate}
                        />
                    </div>
                </div>


                <Button onClick={handleGenerateReport} disabled={generating || !startDate || !endDate}>
                    {generating ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Generating...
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
                    {loading && reports.length === 0 ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            <p>Loading Financial Reports...</p>
                        </div>
                    ) : error ? (
                        <div className="text-red-500 text-center py-8">{error}</div>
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
                                                const value = report[column.key as keyof T.FinancialReport];
                                                if (['total_sales_revenue', 'total_purchase_cost', 'total_supplier_payments_made', 'total_customer_payments_received'].includes(column.key)) {
                                                    return <TableCell key={column.key}>{formatCurrency(String(value))}</TableCell>;
                                                } else if (['start_date', 'end_date', 'generated_at'].includes(column.key)) {
                                                    return <TableCell key={column.key}>{formatDateTime(String(value))}</TableCell>;
                                                } else {
                                                    return <TableCell key={column.key}>{String(value)}</TableCell>;
                                                }
                                            })}
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={columns.length} className="text-center h-24">
                                            No reports found
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-between border-t py-4">
                        <div className="text-xs text-muted-foreground">
                            Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> reports
                        </div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                                </PaginationItem>
                                {generatePageNumbers().map((page, index) => (
                                    <PaginationItem key={index}>
                                        {page === '...' ? (
                                            <span className="px-4 py-2">...</span>
                                        ) : (
                                            <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>{page}</PaginationLink>
                                        )}
                                    </PaginationItem>
                                ))}
                                <PaginationItem>
                                    <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}

export default FinancialReportsPage;