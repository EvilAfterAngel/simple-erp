// app/(protected)/Accounts/features/reports/pages/SalesReportPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, subDays, parseISO, isAfter } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Calendar, Search, AlertCircle, ArrowLeft, Download } from "lucide-react";

// Types
import { SalesSummaryReport, ProductPerformanceReportItem } from "../../types/account-types";

// Actions
import { getSalesSummary, getProductPerformance } from "../../actions/account-actions";
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";
import { formatCurrency } from "@/lib/utils/utils";



export default function SalesReportPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [summaryReport, setSummaryReport] = useState<SalesSummaryReport | null>(null);
    const [productReport, setProductReport] = useState<ProductPerformanceReportItem[]>([]);
    const [branches, setBranches] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingBranches, setIsLoadingBranches] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), "yyyy-MM-dd"));
    const [endDate, setEndDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
    const [selectedBranch, setSelectedBranch] = useState<string>("all");

    const canView = can("view_salereport");

    useEffect(() => {
        const fetchBranches = async () => {
            setIsLoadingBranches(true);
            try {
                const data = await getAllBranches();
                setBranches(Array.isArray(data) ? data : []);
            } catch (err) {
                setError("Failed to load branches");
            } finally {
                setIsLoadingBranches(false);
            }
        };
        fetchBranches();
    }, []);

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
            setError("You don't have permission to view sales reports");
            return;
        }

        setIsLoading(true);
        setError(null);
        setSummaryReport(null);
        setProductReport([]);

        const branchId = selectedBranch !== "all" ? parseInt(selectedBranch) : undefined;

        try {
            const [summaryResult, productResult] = await Promise.all([
                getSalesSummary({ start_date: startDate, end_date: endDate, branch_id: branchId }),
                getProductPerformance({ start_date: startDate, end_date: endDate, branch_id: branchId }),
            ]);

            if ("error" in summaryResult) throw new Error(summaryResult.error);
            if ("error" in productResult) throw new Error(productResult.error);

            setSummaryReport(summaryResult);
            setProductReport(productResult);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate report");
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedBranch, canView]);

    useEffect(() => {
        if (!isLoadingBranches) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingBranches]);

    if (!canView) {
        return (
            <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <p className="text-muted-foreground">You don't have permission to view sales reports.</p>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                </Button>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Sales & Performance Reports</h2>
                    <p className="text-muted-foreground text-sm">Analyze sales trends, gross profit, and top-performing products</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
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
                        <div className="flex-1 min-w-[180px]">
                            <label className="text-sm font-medium block mb-2">Branch</label>
                            <Select value={selectedBranch} onValueChange={setSelectedBranch} disabled={isLoadingBranches}>
                                <SelectTrigger>
                                    <SelectValue placeholder={isLoadingBranches ? "Loading..." : "All Branches"} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Branches</SelectItem>
                                    {branches.map((branch) => (
                                        <SelectItem key={branch.id} value={branch.id.toString()}>
                                            {branch.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <Button onClick={handleGenerateReport} disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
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
                    <p className="mt-2 text-muted-foreground">Generating report...</p>
                </div>
            )}

            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {!isLoading && !error && summaryReport && (
                <>
                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Net Sales</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{formatCurrency(summaryReport.net_sales)}</div>
                                <p className="text-xs text-muted-foreground">Gross: {formatCurrency(summaryReport.total_gross_sales)}</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Gross Profit</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{formatCurrency(summaryReport.gross_profit)}</div>
                                <p className="text-xs text-muted-foreground">COGS: {formatCurrency(summaryReport.cost_of_goods_sold)}</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Items Sold</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{summaryReport.total_items_sold.toLocaleString()}</div>
                                <p className="text-xs text-muted-foreground">{summaryReport.total_items_returned.toLocaleString()} items returned</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Returns Value</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-orange-600">{formatCurrency(summaryReport.total_returns_value)}</div>
                                <p className="text-xs text-muted-foreground">Value of all processed returns</p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Product Performance Table */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Top Performing Products</CardTitle>
                            <CardDescription>Products ranked by total revenue</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Product</TableHead>
                                        <TableHead>SKU</TableHead>
                                        <TableHead className="text-right">Units Sold</TableHead>
                                        <TableHead className="text-right">Total Revenue</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {productReport.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                                No product sales data for this period
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        productReport.map((item, index) => (
                                            <TableRow key={index}>
                                                <TableCell className="font-medium">{item.product_name}</TableCell>
                                                <TableCell>{item.product_sku}</TableCell>
                                                <TableCell className="text-right">{item.units_sold.toLocaleString()}</TableCell>
                                                <TableCell className="text-right font-semibold">{formatCurrency(item.total_revenue)}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}