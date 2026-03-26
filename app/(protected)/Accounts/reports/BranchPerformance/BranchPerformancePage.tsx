// app/(protected)/Accounts/features/reports/pages/BranchPerformancePage.tsx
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, ArrowLeft, RefreshCw, Building, TrendingUp, TrendingDown, Download } from "lucide-react";

// Types
import { BranchPerformanceReport } from "../../types/account-types";

// Actions
import { getBranchPerformance } from "../../actions/account-actions";
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

export default function BranchPerformancePage() {
    const router = useRouter();
    const { can } = useAuth();
    const [reportData, setReportData] = useState<BranchPerformanceReport | null>(null);
    const [branches, setBranches] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingBranches, setIsLoadingBranches] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), "yyyy-MM-dd"));
    const [endDate, setEndDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
    const [selectedBranch, setSelectedBranch] = useState<string>("");

    const canView = can("view_report");

    // Fetch branches
    useEffect(() => {
        const fetchBranches = async () => {
            setIsLoadingBranches(true);
            try {
                const data = await getAllBranches();
                const activeBranches = Array.isArray(data) ? data.filter((b: any) => b.is_active) : [];
                setBranches(activeBranches);
                if (activeBranches.length > 0) {
                    setSelectedBranch(String(activeBranches[0].id));
                }
            } catch (err) {
                setError("Failed to load branches");
            } finally {
                setIsLoadingBranches(false);
            }
        };
        fetchBranches();
    }, []);

    const validateInputs = () => {
        if (!selectedBranch) {
            setFilterError("You must select a branch");
            return false;
        }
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
        if (!validateInputs()) return;
        if (!canView) {
            setError("You don't have permission to view this report");
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const result = await getBranchPerformance({
                branch_id: parseInt(selectedBranch),
                start_date: startDate,
                end_date: endDate,
            });
            if ("error" in result) throw new Error(result.error);
            setReportData(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate report");
        } finally {
            setIsLoading(false);
        }
    }, [selectedBranch, startDate, endDate, canView]);

    useEffect(() => {
        if (!isLoadingBranches && selectedBranch && canView) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingBranches, selectedBranch, canView]);

    const handleExport = () => {
        toast.info("Export functionality coming soon");
    };

    const selectedBranchName = branches.find((b) => String(b.id) === selectedBranch)?.name || "Selected Branch";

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
                    <h2 className="text-2xl font-bold">Branch Performance Report</h2>
                    <p className="text-muted-foreground text-sm">Analyze profitability of individual branches</p>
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
                        <div className="flex-1 min-w-[200px]">
                            <label className="text-sm font-medium block mb-2">Branch</label>
                            <Select value={selectedBranch} onValueChange={setSelectedBranch} disabled={isLoadingBranches}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a Branch" />
                                </SelectTrigger>
                                <SelectContent>
                                    {branches.map((branch) => (
                                        <SelectItem key={branch.id} value={String(branch.id)}>
                                            {branch.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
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
                            {isLoading ? "Loading..." : "Analyze"}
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
                    <p className="mt-2">Analyzing branch performance...</p>
                </div>
            )}

            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {!isLoading && !error && reportData && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Building className="h-5 w-5 text-primary" />
                            Performance Report for: {selectedBranchName}
                        </CardTitle>
                        <CardDescription>
                            Profitability analysis from {reportData.start_date} to {reportData.end_date}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Main Profitability Card */}
                        <Card className={reportData.total_operating_profit >= 0 ? "bg-green-50/50 dark:bg-green-950/20" : "bg-red-50/50 dark:bg-red-950/20"}>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Total Operating Profit</CardTitle>
                                {reportData.total_operating_profit >= 0 ? (
                                    <TrendingUp className="h-4 w-4 text-green-600" />
                                ) : (
                                    <TrendingDown className="h-4 w-4 text-red-600" />
                                )}
                            </CardHeader>
                            <CardContent>
                                <div
                                    className={`text-4xl font-bold ${reportData.total_operating_profit >= 0 ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"
                                        }`}
                                >
                                    {formatCurrency(reportData.total_operating_profit)}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">Gross Profit minus all operational expenses</p>
                            </CardContent>
                        </Card>

                        {/* Breakdown Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Sales Column */}
                            <div className="space-y-4">
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">Net Sales</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">{formatCurrency(reportData.net_sales)}</div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">Cost of Goods Sold (COGS)</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-red-600">{formatCurrency(reportData.cost_of_goods_sold)}</div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Profit Column */}
                            <div>
                                <Card className="bg-primary/10 dark:bg-primary/20">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">Gross Profit</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-primary">{formatCurrency(reportData.gross_profit)}</div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Expenses Column */}
                            <div className="space-y-4">
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">Operating Expenses</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-red-600">{formatCurrency(reportData.operating_expenses)}</div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">Payroll Expenses</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-red-600">{formatCurrency(reportData.payroll_expenses)}</div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>

                        {/* Visual Breakdown */}
                        <div>
                            <h4 className="text-sm font-medium mb-2">Profit Breakdown</h4>
                            <div className="w-full bg-secondary rounded-full h-6 flex overflow-hidden">
                                {reportData.gross_profit > 0 && (
                                    <div
                                        className="bg-green-500 h-6 flex items-center justify-center text-white text-xs font-bold"
                                        style={{
                                            width: `${Math.max(
                                                0,
                                                Math.min(100, (reportData.total_operating_profit / reportData.gross_profit) * 100)
                                            )}%`,
                                        }}
                                        title={`Operating Profit: ${formatCurrency(reportData.total_operating_profit)}`}
                                    >
                                        {reportData.total_operating_profit / reportData.gross_profit > 0.1 && "Profit"}
                                    </div>
                                )}
                                {reportData.gross_profit > 0 && (
                                    <div
                                        className="bg-red-500 h-6 flex items-center justify-center text-white text-xs font-bold"
                                        style={{
                                            width: `${Math.max(
                                                0,
                                                Math.min(
                                                    100,
                                                    ((reportData.operating_expenses + reportData.payroll_expenses) / reportData.gross_profit) * 100
                                                )
                                            )}%`,
                                        }}
                                        title={`Total Expenses: ${formatCurrency(reportData.operating_expenses + reportData.payroll_expenses)}`}
                                    >
                                        {(reportData.operating_expenses + reportData.payroll_expenses) / reportData.gross_profit > 0.1 && "Expenses"}
                                    </div>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}