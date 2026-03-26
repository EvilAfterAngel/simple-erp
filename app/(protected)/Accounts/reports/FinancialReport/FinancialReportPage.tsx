// app/(protected)/Accounts/features/reports/pages/FinancialReportPage.tsx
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertCircle, ArrowLeft, RefreshCw, DollarSign, Banknote, Receipt, TrendingUp, TrendingDown, Download } from "lucide-react";

// Types
import { CashFlowReport, AccountsReceivableSummary, AccountsPayableSummary } from "../../types/account-types";

// Actions
import { getCashFlowSummary, getAccountsReceivableSummary, getAccountsPayableSummary } from "../../actions/account-actions";
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

export default function FinancialReportPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [cashFlowReport, setCashFlowReport] = useState<CashFlowReport | null>(null);
    const [arSummary, setArSummary] = useState<AccountsReceivableSummary | null>(null);
    const [apSummary, setApSummary] = useState<AccountsPayableSummary | null>(null);
    const [branches, setBranches] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingBranches, setIsLoadingBranches] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<string>("cash-flow");
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), "yyyy-MM-dd"));
    const [endDate, setEndDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
    const [selectedBranch, setSelectedBranch] = useState<string>("all");

    const canView = can("view_report");

    // Fetch branches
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
            setFilterError("Both start and end dates are required for cash flow report");
            return false;
        }
        if (isAfter(parseISO(startDate), parseISO(endDate))) {
            setFilterError("Start date cannot be after end date");
            return false;
        }
        setFilterError(null);
        return true;
    };

    const fetchCashFlow = useCallback(async () => {
        if (!validateDates()) return;
        setIsLoading(true);
        setError(null);
        try {
            const result = await getCashFlowSummary({
                start_date: startDate,
                end_date: endDate,
                branch_id: selectedBranch !== "all" ? parseInt(selectedBranch) : undefined,
            });
            if ("error" in result) throw new Error(result.error);
            setCashFlowReport(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load cash flow report");
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedBranch]);

    const fetchARAP = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const [ar, ap] = await Promise.all([getAccountsReceivableSummary(), getAccountsPayableSummary()]);
            if ("error" in ar) throw new Error(ar.error);
            if ("error" in ap) throw new Error(ap.error);
            setArSummary(ar);
            setApSummary(ap);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load AR/AP data");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isLoadingBranches && canView) {
            if (activeTab === "cash-flow") fetchCashFlow();
            else if (activeTab === "arap") fetchARAP();
        }
    }, [activeTab, isLoadingBranches, canView, fetchCashFlow, fetchARAP]);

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

    if (isLoadingBranches) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Financial Reports</h2>
                    <p className="text-muted-foreground text-sm">Analyze cash flow, accounts receivable, and accounts payable</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleExport} disabled={!cashFlowReport && !arSummary}>
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                    <TabsTrigger value="cash-flow" className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" /> Cash Flow Analysis
                    </TabsTrigger>
                    <TabsTrigger value="arap" className="flex items-center gap-2">
                        <Banknote className="h-4 w-4" /> AR/AP Summary
                    </TabsTrigger>
                </TabsList>

                {/* Cash Flow Tab */}
                <TabsContent value="cash-flow">
                    <Card className="mb-6">
                        <CardHeader>
                            <CardTitle>Filters</CardTitle>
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
                                    <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="All Branches" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Branches</SelectItem>
                                            {branches.map((branch) => (
                                                <SelectItem key={branch.id} value={String(branch.id)}>
                                                    {branch.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button onClick={fetchCashFlow} disabled={isLoading}>
                                    <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                                    Generate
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
                            <p className="mt-2">Loading cash flow data...</p>
                        </div>
                    )}

                    {error && !isLoading && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!isLoading && !error && cashFlowReport && (
                        <CashFlowDisplay report={cashFlowReport} />
                    )}
                </TabsContent>

                {/* AR/AP Tab */}
                <TabsContent value="arap">
                    {isLoading && (
                        <div className="text-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                            <p className="mt-2">Loading AR/AP data...</p>
                        </div>
                    )}

                    {error && !isLoading && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!isLoading && !error && arSummary && apSummary && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Receipt className="h-5 w-5 text-red-600" />
                                            Accounts Receivable
                                        </CardTitle>
                                        <CardDescription>Money owed to the company by customers</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-4">
                                            <div className="flex justify-between items-center border-b pb-2">
                                                <span className="text-muted-foreground">Total Sales Outstanding</span>
                                                <span className="font-semibold">{formatCurrency(arSummary.total_sales_outstanding)}</span>
                                            </div>
                                            <div className="flex justify-between items-center border-b pb-2">
                                                <span className="text-muted-foreground">Total Paid Received</span>
                                                <span className="font-semibold text-green-600">{formatCurrency(arSummary.total_paid_received)}</span>
                                            </div>
                                            <div className="flex justify-between items-center pt-2">
                                                <span className="font-bold">Net Accounts Receivable</span>
                                                <span className="text-xl font-bold text-red-600">{formatCurrency(arSummary.net_accounts_receivable)}</span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Receipt className="h-5 w-5 text-blue-600" />
                                            Accounts Payable
                                        </CardTitle>
                                        <CardDescription>Money owed by the company to suppliers</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-4">
                                            <div className="flex justify-between items-center border-b pb-2">
                                                <span className="text-muted-foreground">Total Purchases Liability</span>
                                                <span className="font-semibold">{formatCurrency(apSummary.total_purchases_liability)}</span>
                                            </div>
                                            <div className="flex justify-between items-center border-b pb-2">
                                                <span className="text-muted-foreground">Total Paid Made</span>
                                                <span className="font-semibold text-green-600">{formatCurrency(apSummary.total_paid_made)}</span>
                                            </div>
                                            <div className="flex justify-between items-center pt-2">
                                                <span className="font-bold">Net Accounts Payable</span>
                                                <span className="text-xl font-bold text-blue-600">{formatCurrency(apSummary.net_accounts_payable)}</span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Working Capital Analysis</CardTitle>
                                    <CardDescription>Net liquidity position</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="p-4 border rounded-lg text-center">
                                            <p className="text-sm text-muted-foreground">Accounts Receivable</p>
                                            <p className="text-xl font-bold text-red-600">{formatCurrency(arSummary.net_accounts_receivable)}</p>
                                        </div>
                                        <div className="p-4 border rounded-lg text-center">
                                            <p className="text-sm text-muted-foreground">Accounts Payable</p>
                                            <p className="text-xl font-bold text-blue-600">{formatCurrency(apSummary.net_accounts_payable)}</p>
                                        </div>
                                        <div className="p-4 border rounded-lg text-center bg-primary/5">
                                            <p className="text-sm text-muted-foreground">Net Working Capital</p>
                                            <p className={`text-xl font-bold ${arSummary.net_accounts_receivable - apSummary.net_accounts_payable >= 0 ? "text-green-600" : "text-red-600"}`}>
                                                {formatCurrency(arSummary.net_accounts_receivable - apSummary.net_accounts_payable)}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}

function CashFlowDisplay({ report }: { report: CashFlowReport }) {
    const isPositive = report.net_cash_flow >= 0;

    return (
        <div className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="bg-green-50/50 dark:bg-green-950/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-green-600" />
                            Total Inflow
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-700 dark:text-green-400">{formatCurrency(report.total_inflow)}</div>
                        <p className="text-xs text-muted-foreground">Customer payments & income</p>
                    </CardContent>
                </Card>

                <Card className="bg-red-50/50 dark:bg-red-950/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <TrendingDown className="h-4 w-4 text-red-600" />
                            Total Outflow
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-700 dark:text-red-400">{formatCurrency(report.total_outflow)}</div>
                        <p className="text-xs text-muted-foreground">Expenses & payments</p>
                    </CardContent>
                </Card>

                <Card className={isPositive ? "bg-primary/10 dark:bg-primary/20" : "bg-destructive/10"}>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Net Cash Flow</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold flex items-center gap-2 ${isPositive ? "text-green-600" : "text-red-600"}`}>
                            {isPositive ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
                            {formatCurrency(report.net_cash_flow)}
                        </div>
                        <p className="text-xs text-muted-foreground">Period result</p>
                    </CardContent>
                </Card>

                <Card className="bg-blue-50/50 dark:bg-blue-950/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Cash Flow Margin</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                            {report.total_inflow > 0 ? `${((report.net_cash_flow / report.total_inflow) * 100).toFixed(1)}%` : "0%"}
                        </div>
                        <p className="text-xs text-muted-foreground">Net vs Inflow</p>
                    </CardContent>
                </Card>
            </div>

            {/* Inflow and Outflow Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Inflow Details */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Banknote className="h-5 w-5 text-green-600" />
                            Inflow Breakdown
                        </CardTitle>
                        <CardDescription>Sources of cash inflow</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader className="bg-secondary/50">
                                <TableRow>
                                    <TableHead>Category</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead className="text-right">% of Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell className="font-medium">Customer Payments</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(report.details_inflow.customer_payments_received)}</TableCell>
                                    <TableCell className="text-right">
                                        {report.total_inflow > 0
                                            ? `${((report.details_inflow.customer_payments_received / report.total_inflow) * 100).toFixed(1)}%`
                                            : "0%"}
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-medium">Other Income/Deposits</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(report.details_inflow.other_income)}</TableCell>
                                    <TableCell className="text-right">
                                        {report.total_inflow > 0
                                            ? `${((report.details_inflow.other_income / report.total_inflow) * 100).toFixed(1)}%`
                                            : "0%"}
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                {/* Outflow Details */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Receipt className="h-5 w-5 text-red-600" />
                            Outflow Breakdown
                        </CardTitle>
                        <CardDescription>Where cash was spent</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader className="bg-secondary/50">
                                <TableRow>
                                    <TableHead>Category</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead className="text-right">% of Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell className="font-medium">Supplier Payments</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(report.details_outflow.supplier_payments_made)}</TableCell>
                                    <TableCell className="text-right">
                                        {report.total_outflow > 0
                                            ? `${((report.details_outflow.supplier_payments_made / report.total_outflow) * 100).toFixed(1)}%`
                                            : "0%"}
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-medium">Operating Expenses</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(report.details_outflow.operating_expenses)}</TableCell>
                                    <TableCell className="text-right">
                                        {report.total_outflow > 0
                                            ? `${((report.details_outflow.operating_expenses / report.total_outflow) * 100).toFixed(1)}%`
                                            : "0%"}
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-medium">Payroll Paid</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(report.details_outflow.payroll_paid)}</TableCell>
                                    <TableCell className="text-right">
                                        {report.total_outflow > 0
                                            ? `${((report.details_outflow.payroll_paid / report.total_outflow) * 100).toFixed(1)}%`
                                            : "0%"}
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-medium">Customer Refunds</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(report.details_outflow.customer_refunds_paid)}</TableCell>
                                    <TableCell className="text-right">
                                        {report.total_outflow > 0
                                            ? `${((report.details_outflow.customer_refunds_paid / report.total_outflow) * 100).toFixed(1)}%`
                                            : "0%"}
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}