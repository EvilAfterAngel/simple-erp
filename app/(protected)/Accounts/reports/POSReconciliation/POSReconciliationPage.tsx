// app/(protected)/Accounts/features/reports/pages/POSReconciliationPage.tsx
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, ArrowLeft, RefreshCw, Banknote, Download } from "lucide-react";

// Types
import { DailyPOSReconciliationReport, DailyReconciliationDay } from "../../types/account-types";

// Actions
import { getDailyPOSReconciliation } from "../../actions/account-actions";
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

export default function POSReconciliationPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [reportData, setReportData] = useState<DailyPOSReconciliationReport | null>(null);
    const [branches, setBranches] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingBranches, setIsLoadingBranches] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 7), "yyyy-MM-dd"));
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
            const result = await getDailyPOSReconciliation({
                start_date: startDate,
                end_date: endDate,
                branch_id: selectedBranch !== "all" ? parseInt(selectedBranch) : undefined,
            });
            if ("error" in result) throw new Error(result.error);
            setReportData(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate report");
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedBranch, canView]);

    useEffect(() => {
        if (!isLoadingBranches && canView) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingBranches, canView]);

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
                    <h2 className="text-2xl font-bold">Daily POS Reconciliation</h2>
                    <p className="text-muted-foreground text-sm">Detailed breakdown of payments received by day, branch, and payment method</p>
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
                        <div className="flex-1 min-w-[180px]">
                            <label className="text-sm font-medium block mb-2">Branch</label>
                            <Select value={selectedBranch} onValueChange={setSelectedBranch} disabled={isLoadingBranches}>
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
                        <Button onClick={handleGenerateReport} disabled={isLoading}>
                            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                            {isLoading ? "Loading..." : "Refresh"}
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
                    <p className="mt-2">Loading reconciliation data...</p>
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
                    {/* Grand Total Card */}
                    <Card className="bg-primary/10 dark:bg-primary/20">
                        <CardHeader>
                            <CardTitle className="flex items-center text-primary">
                                <Banknote className="h-6 w-6 mr-3" />
                                Grand Total Received
                            </CardTitle>
                            <CardDescription>Total amount received across all days and branches</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-4xl font-bold text-primary">{formatCurrency(reportData.grand_total_received)}</p>
                        </CardContent>
                    </Card>

                    {/* Daily Breakdown */}
                    <div className="space-y-4">
                        <h2 className="text-2xl font-semibold">Daily Breakdown</h2>
                        {reportData.daily_breakdown.length === 0 ? (
                            <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>No payment data found for the selected period.</AlertDescription>
                            </Alert>
                        ) : (
                            reportData.daily_breakdown.map((day, index) => (
                                <DailyBreakdownCard key={index} day={day} />
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// Daily Breakdown Card Component
function DailyBreakdownCard({ day }: { day: DailyReconciliationDay }) {
    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="text-xl">{format(parseISO(day.date), "EEEE, MMM dd, yyyy")}</CardTitle>
                        <CardDescription>Total received for the day</CardDescription>
                    </div>
                    <div className="text-2xl font-bold text-primary">{formatCurrency(day.day_total_received)}</div>
                </div>
            </CardHeader>
            <CardContent>
                {day.branches.length > 0 ? (
                    <Accordion type="single" collapsible className="w-full">
                        {day.branches.map((branch, idx) => (
                            <AccordionItem value={`item-${idx}`} key={idx}>
                                <AccordionTrigger>
                                    <div className="flex justify-between w-full pr-4">
                                        <span className="font-semibold">{branch.branch_name}</span>
                                        <span className="text-muted-foreground">{formatCurrency(branch.total_received)}</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                    <div className="px-4 py-2 bg-secondary/50 rounded-md">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Payment Method</TableHead>
                                                    <TableHead className="text-right">Transactions</TableHead>
                                                    <TableHead className="text-right">Amount Received</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {Object.entries(branch.methods).map(([methodName, details]) => (
                                                    <TableRow key={methodName}>
                                                        <TableCell className="font-medium">{methodName}</TableCell>
                                                        <TableCell className="text-right">{details.count.toLocaleString()}</TableCell>
                                                        <TableCell className="text-right font-semibold">{formatCurrency(details.amount)}</TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                ) : (
                    <p className="text-muted-foreground text-center py-4">No transactions recorded for this day.</p>
                )}
            </CardContent>
        </Card>
    );
}