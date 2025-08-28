'use client';

import React, { useState, useEffect } from 'react';
import * as Actions from '@/app/inventory/reports/actions/reports';
import * as T from '@/app/inventory/reports/types/ReportTypes';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";
import { addDays } from 'date-fns';
import Link from 'next/link';

function StockReportPage() {
    const [reports, setReports] = useState<T.StockReport[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [params, setParams] = useState(new URLSearchParams(''));
    const [date, setDate] = useState<DateRange | undefined>({
        from: new Date(),
        to: addDays(new Date(), 7),
    });

    const columns = [
        { key: 'product_name', label: 'Product Name' },
        { key: 'product_sku', label: 'Product SKU' },
        { key: 'warehouse_name', label: 'Warehouse' },
        { key: 'quantity', label: 'Quantity' },
        { key: 'report_date', label: 'Report Date' },
    ];

    useEffect(() => {
        async function loadReports() {
            setLoading(true);
            setError(null);

            try {
                const data = await Actions.getStockReports(params);
                console.log("API Data:", data);
                setReports(data.results);
            } catch (e: any) {
                setError(e.message || 'Failed to load stock reports.');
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

    const loadReports = async () => {
        setLoading(true);
        setError(null);

        try {
            const data = await Actions.getStockReports(params);
            console.log("API Data:", data);
            setReports(data.results);
        } catch (e: any) {
            setError(e.message || 'Failed to load stock reports.');
        } finally {
            setLoading(false);
        }
    }

    const handleGenerateReport = async () => {
        setLoading(true);
        setError(null);

        if (!date?.from) {
            toast.error("Please select a valid date.");
            setLoading(false);
            return;
        }

        const reportDate = format(date.from, 'yyyy-MM-dd');

        try {
            const result = await Actions.generateStockReport(reportDate);
            if (result.success) {
                toast.success("Stock report generated successfully!", {
                    description: result.message,
                });
                
                await loadReports();
            } else {
                toast.error("Failed to generate stock report.", {
                    description: result.message || 'An unexpected error occurred.',
                });
            }
        } catch (e: any) {
            toast.error("Failed to generate stock reports.", {
                description: e.message || 'An unexpected error occurred.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Stock Reports</h1>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <Input
                    type="text"
                    placeholder="Search by Product Name"
                    value={search}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="max-w-sm"
                />

                <div className="flex items-center gap-2">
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
                                    format(date.from, "yyyy-MM-dd")
                                ) : (
                                    <span>Pick a date</span>
                                )}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                            <Calendar
                                mode="single"
                                defaultMonth={date?.from}
                                selected={date}
                                onSelect={setDate}
                                disabled={{ before: new Date() }}
                                numberOfMonths={2}
                            />
                        </PopoverContent>
                    </Popover>

                    <Button onClick={handleGenerateReport} disabled={loading || !date?.from}>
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

            </div>
            <Card className="rounded-md border">
                <CardHeader>
                    <CardTitle>Stock Report Data</CardTitle>
                    <CardDescription>
                        Here you can view and manage stock report data.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading && reports.length === 0 ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            <p>Loading Stock Reports...</p>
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
                                {reports.map(report => (
                                    report.items.map(item => (
                                        <TableRow key={`${report.id}-${item.product_name}-${item.warehouse_name}`}>
                                            <TableCell>
                                              <Link href={`/inventory/reports/stock/${report.id}`}>
                                                  {item.product_name}
                                              </Link>
                                            </TableCell>
                                            <TableCell>{item.product_sku}</TableCell>
                                            <TableCell>{item.warehouse_name}</TableCell>
                                            <TableCell>{item.quantity}</TableCell>
                                            <TableCell>{report.report_date}</TableCell>
                                        </TableRow>
                                    ))
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

export default StockReportPage;