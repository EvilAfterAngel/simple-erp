'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, AlertCircle, ArrowLeft, RefreshCw, Building, DollarSign, TrendingUp, TrendingDown, FileSpreadsheet } from 'lucide-react';
import { format, subDays, isAfter, parseISO } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Link from 'next/link';
import { formatCurrency, formatDate } from '@/lib/utils/utils';

import { getBranchPerformance } from "@/app/(protected)/Accounts/reports/actions/actions";
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { ApiError, BranchPerformanceReport } from '@/app/(protected)/Accounts/reports/types/Types';

// ===================================================================
// Branch Performance Report Display Component
// ===================================================================
const BranchPerformanceReportComponent = ({ report, branchName }: { report: BranchPerformanceReport, branchName: string }) => {
    const isProfitable = report.total_operating_profit >= 0;
    const totalExpenses = report.operating_expenses + report.payroll_expenses;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5 text-primary" />
                    Performance Report for: {branchName}
                </CardTitle>
                <CardDescription>
                    Profitability analysis from {report.start_date} to {report.end_date}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Main Profitability Card */}
                <Card className={isProfitable ? "bg-green-50/50 dark:bg-green-950/20" : "bg-red-50/50 dark:bg-red-950/20"}>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Operating Profit</CardTitle>
                        {isProfitable ? <TrendingUp className="h-4 w-4 text-green-600" /> : <TrendingDown className="h-4 w-4 text-red-600" />}
                    </CardHeader>
                    <CardContent>
                        <div className={`text-4xl font-bold ${isProfitable ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                            {formatCurrency(report.total_operating_profit)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Gross Profit minus all operational expenses</p>
                    </CardContent>
                </Card>

                {/* Breakdown Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Sales Column */}
                    <div className="space-y-4">
                        <StatCard title="Net Sales" value={report.net_sales} isCurrency />
                        <StatCard title="Cost of Goods Sold (COGS)" value={report.cost_of_goods_sold} isCurrency isExpense />
                    </div>
                    {/* Profit Column */}
                    <div className="space-y-4">
                        <StatCard title="Gross Profit" value={report.gross_profit} isCurrency className="bg-primary/10 dark:bg-primary/20" />
                    </div>
                    {/* Expenses Column */}
                    <div className="space-y-4">
                        <StatCard title="Operating Expenses" value={report.operating_expenses} isCurrency isExpense />
                        <StatCard title="Payroll Expenses" value={report.payroll_expenses} isCurrency isExpense />
                    </div>
                </div>

                {/* Visual Breakdown */}
                <div className="pt-4">
                    <h4 className="text-sm font-medium mb-2">Profit Breakdown</h4>
                    <div className="w-full bg-secondary rounded-full h-6 flex overflow-hidden">
                        {report.gross_profit > 0 && (
                            <div
                                className="bg-green-500 h-6 flex items-center justify-center text-white text-xs font-bold"
                                style={{ width: `${(report.total_operating_profit / report.gross_profit) * 100}%` }}
                                title={`Operating Profit: ${formatCurrency(report.total_operating_profit)}`}
                            >
                                Profit
                            </div>
                        )}
                        {report.gross_profit > 0 && (
                             <div
                                className="bg-red-500 h-6 flex items-center justify-center text-white text-xs font-bold"
                                style={{ width: `${(totalExpenses / report.gross_profit) * 100}%` }}
                                title={`Total Expenses: ${formatCurrency(totalExpenses)}`}
                            >
                                Expenses
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

const StatCard = ({ title, value, isCurrency, isExpense, className }: { title: string, value: number, isCurrency?: boolean, isExpense?: boolean, className?: string }) => (
    <Card className={className}>
        <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
        </CardHeader>
        <CardContent>
            <div className={`text-2xl font-bold ${isExpense ? 'text-red-600' : ''}`}>
                {isCurrency ? formatCurrency(value) : value.toLocaleString()}
            </div>
        </CardContent>
    </Card>
);

// ===================================================================
// MAIN PAGE COMPONENT
// ===================================================================
export default function BranchPerformancePage() {
    // State for report data
    const [reportData, setReportData] = useState<BranchPerformanceReport | null>(null);

    // State for UI and filters
    const [branches, setBranches] = useState<Branch[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingFilters, setIsLoadingFilters] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);

    // Filter states
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [selectedBranchId, setSelectedBranchId] = useState<string>('');
    
    // Fetch branches for the filter dropdown
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingFilters(true);
            try {
                const branchesData = await getAllBranches();
                const activeBranches = Array.isArray(branchesData) ? branchesData.filter(b => b.is_active) : [];
                setBranches(activeBranches);
                // Set default selection to the first branch
                if (activeBranches.length > 0) {
                    setSelectedBranchId(String(activeBranches[0].id));
                }
            } catch (err) {
                setError('Failed to load branch data. Please refresh the page.');
            } finally {
                setIsLoadingFilters(false);
            }
        };
        fetchFilterData();
    }, []);

    const validateInputs = () => {
        if (!selectedBranchId) {
            setFilterError("You must select a branch.");
            return false;
        }
        if (!startDate || !endDate) {
            setFilterError("Both start and end dates are required.");
            return false;
        }
        if (isAfter(parseISO(startDate), parseISO(endDate))) {
            setFilterError("Start date cannot be after end date.");
            return false;
        }
        setFilterError(null);
        return true;
    };

    const handleGenerateReport = useCallback(async () => {
        if (!validateInputs()) return;

        setIsLoading(true);
        setError(null);
        setReportData(null);
        
        try {
            const filters = {
                branch_id: parseInt(selectedBranchId),
                start_date: startDate,
                end_date: endDate,
            };

            const result = await getBranchPerformance(filters);

            if ('error' in result) {
                throw new Error(`Branch Performance Error: ${result.error}`);
            }

            setReportData(result as BranchPerformanceReport);

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedBranchId]);

    // Automatically generate the report on initial load if a branch is pre-selected
    useEffect(() => {
        if (!isLoadingFilters && selectedBranchId) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingFilters, selectedBranchId]);
    
    const selectedBranchName = branches.find(b => String(b.id) === selectedBranchId)?.name || 'Selected Branch';
    
    if (isLoadingFilters) {
        return (
            <div className="container mx-auto py-6 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                <p className="mt-2 text-foreground/80">Loading operational data...</p>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 space-y-6">
            
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Branch Performance Report</h1>
                    <p className="text-muted-foreground mt-2">
                        Analyze the profitability of individual branches over a specific period.
                    </p>
                </div>
                <Button variant="outline" size="sm" asChild>
                    <Link href="/Reports">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Reports
                    </Link>
                </Button>
            </div>

            {/* Filter Bar */}
            <Card>
                <CardContent className="pt-6 flex flex-wrap items-end gap-4">
                    <div className="flex-1 min-w-[200px]">
                        <label className="text-sm font-medium block mb-2">Branch</label>
                        <Select 
                            value={selectedBranchId} 
                            onValueChange={setSelectedBranchId} 
                            disabled={isLoading}
                        >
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
                        <label className="text-sm font-medium block mb-2">Date Range</label>
                        <div className="flex gap-2">
                            <Input 
                                type="date" 
                                value={startDate} 
                                onChange={(e) => setStartDate(e.target.value)} 
                                disabled={isLoading}
                            />
                            <span className="self-center">to</span>
                            <Input 
                                type="date" 
                                value={endDate} 
                                onChange={(e) => setEndDate(e.target.value)} 
                                disabled={isLoading}
                            />
                        </div>
                    </div>
                    <div>
                        <Button
                            onClick={handleGenerateReport}
                            disabled={isLoading || !selectedBranchId}
                            className="min-w-[150px]"
                        >
                            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                            {isLoading ? 'Loading...' : 'Analyze'}
                        </Button>
                    </div>
                </CardContent>
                {filterError && (
                    <Alert variant="destructive" className="mx-6 mb-6">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{filterError}</AlertDescription>
                    </Alert>
                )}
            </Card>

            {/* Display Area */}
            {isLoading && (
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                    <p className="mt-2">Analyzing branch performance...</p>
                </div>
            )}
            
            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}
            
            {!isLoading && !error && reportData && (
                <BranchPerformanceReportComponent report={reportData} branchName={selectedBranchName} />
            )}

            {!isLoading && !error && !reportData && selectedBranchId && (
                 <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>No performance data found for {selectedBranchName} in this period.</AlertDescription>
                </Alert>
            )}

            {!isLoading && !error && !selectedBranchId && (
                <div className="text-center py-12 text-muted-foreground">
                    <Building className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Select a branch to view its performance report.</p>
                </div>
            )}
        </div>
    );
}