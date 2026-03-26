// app/(protected)/Accounts/features/daily-reports/pages/DailySalesPage.tsx
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, subDays } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Calendar as CalendarIcon, ArrowLeft, Printer, Download, AlertCircle } from "lucide-react";

// Types
import { DailySalesReport } from "../../types/account-types";

// Actions
import { getDailySalesReport } from "../../actions/account-actions";

const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

export default function DailySalesPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [reportData, setReportData] = useState<DailySalesReport | null>(null);
    const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 7));
    const [endDate, setEndDate] = useState<Date>(new Date());
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const canView = can("view_report");

    useEffect(() => {
        const fetchData = async () => {
            if (!canView) {
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            setError(null);
            try {
                const fromDateStr = format(startDate, "yyyy-MM-dd");
                const toDateStr = format(endDate, "yyyy-MM-dd");
                const data = await getDailySalesReport(fromDateStr, toDateStr);
                if ("error" in data) throw new Error((data as any).error);
                setReportData(data);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load report");
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [startDate, endDate, canView]);

    const sortedDates = useMemo(() => {
        if (!reportData?.daily_sales) return [];
        return Object.keys(reportData.daily_sales).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    }, [reportData]);

    const columnTotals = useMemo(() => {
        if (!reportData) return {};
        const totals: Record<string, number> = {};
        reportData.branches.forEach((branch: string) => {
            totals[branch] = 0;
        });
        sortedDates.forEach((date: string) => {
            reportData.branches.forEach((branch: string) => {
                totals[branch] += reportData.daily_sales[date]?.[branch] || 0;
            });
        });
        totals["grandTotal"] = Object.values(totals).reduce((sum: number, val: number) => sum + val, 0);
        return totals;
    }, [reportData, sortedDates]);

    const totalSales = columnTotals["grandTotal"] || 0;
    const avgDailySales = totalSales / (sortedDates.length || 1);
    const topBranch = reportData?.branches.reduce((top: string | null, branch: string) => {
        if (!top) return branch;
        return (columnTotals[branch] || 0) > (columnTotals[top] || 0) ? branch : top;
    }, null) || "";

    const handlePrint = () => {
        window.print();
    };

    const handleExport = () => {
        toast.info("Export functionality coming soon");
    };

    if (!canView) {
        return (
            <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <p className="text-muted-foreground">You don't have permission to view this report.</p>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Daily Sales Report</h2>
                    <p className="text-muted-foreground text-sm">Track sales performance across all branches</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handlePrint} disabled={isLoading || !reportData}>
                        <Printer className="mr-2 h-4 w-4" /> Print
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExport} disabled={isLoading || !reportData}>
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                </div>
            </div>

            {/* Date Range Picker */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>Date Range</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-4 items-center">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-[240px] justify-start text-left font-normal">
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {format(startDate, "MMM dd, yyyy")}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar mode="single" selected={startDate} onSelect={(date) => date && setStartDate(date)} initialFocus />
                            </PopoverContent>
                        </Popover>
                        <span>to</span>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-[240px] justify-start text-left font-normal">
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {format(endDate, "MMM dd, yyyy")}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar
                                    mode="single"
                                    selected={endDate}
                                    onSelect={(date) => date && setEndDate(date)}
                                    disabled={startDate ? { before: startDate } : undefined}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setStartDate(subDays(new Date(), 7));
                                    setEndDate(new Date());
                                }}
                            >
                                Last 7 Days
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setStartDate(subDays(new Date(), 30));
                                    setEndDate(new Date());
                                }}
                            >
                                Last 30 Days
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    const today = new Date();
                                    setStartDate(new Date(today.getFullYear(), today.getMonth(), 1));
                                    setEndDate(today);
                                }}
                            >
                                This Month
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Summary Cards */}
            {reportData && sortedDates.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatCurrency(totalSales)}</div>
                            <p className="text-xs text-muted-foreground">{sortedDates.length} days</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Avg. Daily Sales</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatCurrency(avgDailySales)}</div>
                            <p className="text-xs text-muted-foreground">Per day</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Top Branch</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{topBranch || "N/A"}</div>
                            <p className="text-xs text-muted-foreground">Highest sales performer</p>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Sales Data Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Sales Data</CardTitle>
                    <CardDescription>
                        {startDate && endDate
                            ? `${format(startDate, "MMM dd, yyyy")} - ${format(endDate, "MMM dd, yyyy")}`
                            : "Select a date range to view data"}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="text-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                            <p className="mt-2">Loading report...</p>
                        </div>
                    ) : error ? (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    ) : !reportData || sortedDates.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            No sales data found for the selected period.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="font-bold">Date</TableHead>
                                        {reportData.branches.map((branch: string) => (
                                            <TableHead key={branch} className="text-right">
                                                {branch}
                                            </TableHead>
                                        ))}
                                        <TableHead className="text-right font-bold">Daily Total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sortedDates.map((date: string) => {
                                        const dailyTotal = reportData.branches.reduce(
                                            (sum: number, branch: string) => sum + (reportData.daily_sales[date]?.[branch] || 0),
                                            0
                                        );
                                        return (
                                            <TableRow key={date}>
                                                <TableCell className="font-medium whitespace-nowrap">
                                                    {format(new Date(date), "MMM dd, yyyy")}
                                                </TableCell>
                                                {reportData.branches.map((branch: string) => (
                                                    <TableCell key={branch} className="text-right whitespace-nowrap">
                                                        {formatCurrency(reportData.daily_sales[date]?.[branch] || 0)}
                                                    </TableCell>
                                                ))}
                                                <TableCell className="text-right font-bold whitespace-nowrap">
                                                    {formatCurrency(dailyTotal)}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                                <TableFooter>
                                    <TableRow className="bg-muted/50 font-bold">
                                        <TableCell>Total</TableCell>
                                        {reportData.branches.map((branch: string) => (
                                            <TableCell key={branch} className="text-right">
                                                {formatCurrency(columnTotals[branch])}
                                            </TableCell>
                                        ))}
                                        <TableCell className="text-right">{formatCurrency(columnTotals["grandTotal"])}</TableCell>
                                    </TableRow>
                                </TableFooter>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}