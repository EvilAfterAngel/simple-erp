// app/(protected)/Accounts/features/reports/pages/TaxReportPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, subDays, isAfter, parseISO } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertCircle, ArrowLeft, RefreshCw, Factory, TrendingUp, TrendingDown, Download } from "lucide-react";

// Types
import { TaxLiabilityReport } from "../../types/account-types";

// Actions
import { getTaxLiabilityReport } from "../../actions/account-actions";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

export default function TaxReportPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [reportData, setReportData] = useState<TaxLiabilityReport | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), "yyyy-MM-dd"));
    const [endDate, setEndDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));

    const canView = can("view_report");

    const validateDates = () => {
        if (!startDate || !endDate) {
            setFilterError("Both start and end dates are required");
            return false;
        }
        if (isAfter(parseISO(startDate), parseISO(endDate))) {
            setFilterError("Start date cannot be after end date");
            return false;
        }
        setFilterError(null);
        return true;
    };

    const handleGenerateReport = useCallback(async () => {
        if (!validateDates()) return;
        if (!canView) {
            setError("You don't have permission to view this report");
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const result = await getTaxLiabilityReport({ start_date: startDate, end_date: endDate });
            if ("error" in result) throw new Error(result.error);
            setReportData(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate report");
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, canView]);

    useEffect(() => {
        if (canView) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, canView]);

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
                    <h2 className="text-2xl font-bold">Tax Liability Report</h2>
                    <p className="text-muted-foreground text-sm">Analysis of VAT/GST liability for the selected period</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleExport} disabled={!reportData}>
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                </div>
            </div>

            {/* Filter Card */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>Report Filters</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap items-end gap-4">
                        <div className="flex-1 min-w-[180px]">
                            <label className="text-sm font-medium block mb-2">Start Date</label>
                            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                        </div>
                        <div className="flex-1 min-w-[180px]">
                            <label className="text-sm font-medium block mb-2">End Date</label>
                            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                        </div>
                        <Button onClick={handleGenerateReport} disabled={isLoading}>
                            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                            {isLoading ? "Loading..." : "Generate"}
                        </Button>
                    </div>
                    {filterError && (
                        <Alert variant="destructive" className="mt-4">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{filterError}</AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>

            {isLoading && (
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <p className="mt-2">Generating tax report...</p>
                </div>
            )}

            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {!isLoading && !error && reportData && (
                <div className="space-y-6">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <Card className="bg-yellow-50/50 dark:bg-yellow-950/20">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium">Output Tax</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">
                                    {formatCurrency(reportData.tax_summary.total_output_tax)}
                                </div>
                                <p className="text-xs text-muted-foreground">Sales tax collected</p>
                            </CardContent>
                        </Card>
                        <Card className="bg-blue-50/50 dark:bg-blue-950/20">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium">Input Tax</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                                    {formatCurrency(reportData.tax_summary.total_input_tax)}
                                </div>
                                <p className="text-xs text-muted-foreground">Purchase tax paid</p>
                            </CardContent>
                        </Card>
                        <Card
                            className={
                                reportData.tax_summary.net_tax_liability >= 0
                                    ? "bg-red-50/50 dark:bg-red-950/20"
                                    : "bg-green-50/50 dark:bg-green-950/20"
                            }
                        >
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium">Net Tax Liability</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div
                                    className={`text-2xl font-bold flex items-center gap-2 ${reportData.tax_summary.net_tax_liability >= 0 ? "text-red-600" : "text-green-600"
                                        }`}
                                >
                                    {reportData.tax_summary.net_tax_liability >= 0 ? (
                                        <TrendingUp className="h-5 w-5" />
                                    ) : (
                                        <TrendingDown className="h-5 w-5" />
                                    )}
                                    {formatCurrency(Math.abs(reportData.tax_summary.net_tax_liability))}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {reportData.tax_summary.net_tax_liability >= 0 ? "Payable to Authority" : "Refundable by Authority"}
                                </p>
                            </CardContent>
                        </Card>
                        <Card className="bg-purple-50/50 dark:bg-purple-950/20">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium">Effective Tax Rate</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-purple-700 dark:text-purple-400">
                                    {reportData.sales_breakdown.gross_sales > 0
                                        ? `${((reportData.tax_summary.total_output_tax / reportData.sales_breakdown.gross_sales) * 100).toFixed(1)}%`
                                        : "0%"}
                                </div>
                                <p className="text-xs text-muted-foreground">On gross sales</p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sales and Purchase Breakdown */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Sales Breakdown */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <TrendingUp className="h-5 w-5 text-yellow-600" />
                                    Sales Tax Breakdown
                                </CardTitle>
                                <CardDescription>Output tax collected from sales</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader className="bg-secondary/50">
                                        <TableRow>
                                            <TableHead>Item</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                            <TableHead className="text-right">Tax Amount</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <TableRow>
                                            <TableCell className="font-medium">Gross Taxable Sales</TableCell>
                                            <TableCell className="text-right font-semibold">{formatCurrency(reportData.sales_breakdown.gross_sales)}</TableCell>
                                            <TableCell className="text-right text-yellow-600">{formatCurrency(reportData.sales_breakdown.vat_collected)}</TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableCell className="font-medium">VAT Collected</TableCell>
                                            <TableCell className="text-right">
                                                {reportData.sales_breakdown.gross_sales > 0
                                                    ? `${((reportData.sales_breakdown.vat_collected / reportData.sales_breakdown.gross_sales) * 100).toFixed(1)}%`
                                                    : "0%"}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold text-yellow-700">
                                                {formatCurrency(reportData.sales_breakdown.vat_collected)}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableCell className="font-medium">Other Tax Collected</TableCell>
                                            <TableCell className="text-right">
                                                {reportData.sales_breakdown.gross_sales > 0
                                                    ? `${((reportData.sales_breakdown.tax_collected / reportData.sales_breakdown.gross_sales) * 100).toFixed(1)}%`
                                                    : "0%"}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold text-yellow-700">
                                                {formatCurrency(reportData.sales_breakdown.tax_collected)}
                                            </TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>

                        {/* Purchase Breakdown */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <TrendingDown className="h-5 w-5 text-blue-600" />
                                    Purchase Tax Breakdown
                                </CardTitle>
                                <CardDescription>Input tax paid on purchases</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader className="bg-secondary/50">
                                        <TableRow>
                                            <TableHead>Item</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                            <TableHead className="text-right">Tax Amount</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <TableRow>
                                            <TableCell className="font-medium">Gross Taxable Purchases</TableCell>
                                            <TableCell className="text-right font-semibold">
                                                {formatCurrency(reportData.purchase_breakdown.gross_purchases)}
                                            </TableCell>
                                            <TableCell className="text-right text-blue-600">{formatCurrency(reportData.purchase_breakdown.vat_paid)}</TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableCell className="font-medium">VAT Paid</TableCell>
                                            <TableCell className="text-right">
                                                {reportData.purchase_breakdown.gross_purchases > 0
                                                    ? `${((reportData.purchase_breakdown.vat_paid / reportData.purchase_breakdown.gross_purchases) * 100).toFixed(1)}%`
                                                    : "0%"}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold text-blue-700">
                                                {formatCurrency(reportData.purchase_breakdown.vat_paid)}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableCell className="font-medium">Other Tax Paid</TableCell>
                                            <TableCell className="text-right">
                                                {reportData.purchase_breakdown.gross_purchases > 0
                                                    ? `${((reportData.purchase_breakdown.tax_paid / reportData.purchase_breakdown.gross_purchases) * 100).toFixed(1)}%`
                                                    : "0%"}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold text-blue-700">
                                                {formatCurrency(reportData.purchase_breakdown.tax_paid)}
                                            </TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            )}
        </div>
    );
}