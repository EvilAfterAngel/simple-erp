'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Calendar, AlertCircle, ArrowLeft, RefreshCw, BarChart3, Banknote, ChevronsUpDown } from 'lucide-react';
import { format, subDays, isAfter, parseISO } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { formatCurrency, formatDate } from '@/lib/utils/utils';

import { getDailyPOSReconciliation } from "@/app/(protected)/Accounts/reports/actions/actions";
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { ApiError, DailyPOSReconciliationReport, DailyReconciliationDay, ReconciliationBranchDetail, ReconciliationMethodDetail } from '@/app/(protected)/Accounts/reports/types/Types';

// ===================================================================
// Sub-component for displaying a single branch's details within an accordion
// ===================================================================
const BranchMethodsTable = ({ methods }: { methods: Record<string, ReconciliationMethodDetail> | ReconciliationMethodDetail[] }) => {
    // The backend serializer uses a DictField, which becomes an object, so we handle that.
    const methodEntries = Array.isArray(methods) 
        ? methods.map((m, i) => ({ methodName: `Method ${i+1}`, details: m }))
        : Object.entries(methods).map(([methodName, details]) => ({ methodName, details }));

    return (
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
                    {methodEntries.map((entry) => (
                        <TableRow key={entry.methodName}>
                            <TableCell className="font-medium">{entry.methodName}</TableCell>
                            <TableCell className="text-right">{entry.details.count.toLocaleString()}</TableCell>
                            <TableCell className="text-right font-semibold">{formatCurrency(entry.details.amount)}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
};


// ===================================================================
// Sub-component for displaying a single day's breakdown
// ===================================================================
const DailyBreakdownCard = ({ day }: { day: DailyReconciliationDay }) => (
    <Card>
        <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle className="text-xl">{format(parseISO(day.date), 'EEEE, MMM dd, yyyy')}</CardTitle>
                    <CardDescription>Total received for the day</CardDescription>
                </div>
                <div className="text-2xl font-bold text-primary">
                    {formatCurrency(day.day_total_received)}
                </div>
            </div>
        </CardHeader>
        <CardContent>
            {day.branches.length > 0 ? (
                <Accordion type="single" collapsible className="w-full">
                    {day.branches.map((branch, index) => (
                        <AccordionItem value={`item-${index}`} key={index}>
                            <AccordionTrigger>
                                <div className="flex justify-between w-full pr-4">
                                    <span className="font-semibold">{branch.branch_name}</span>
                                    <span className="text-muted-foreground">{formatCurrency(branch.total_received)}</span>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent>
                                <BranchMethodsTable methods={branch.methods} />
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


// ===================================================================
// MAIN PAGE COMPONENT
// ===================================================================
export default function DailyPOSReconciliationPageContent() {
    // State for report data
    const [reportData, setReportData] = useState<DailyPOSReconciliationReport | null>(null);

    // State for UI and filters
    const [branches, setBranches] = useState<Branch[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingFilters, setIsLoadingFilters] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);

    // Filter states
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [selectedBranch, setSelectedBranch] = useState<string>('all');
    
    // Fetch branches for the filter dropdown
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingFilters(true);
            try {
                const branchesData = await getAllBranches();
                setBranches(Array.isArray(branchesData) ? branchesData : []);
            } catch (err) {
                console.error('Failed to load branches:', err);
                setError('Failed to load branch data. Please refresh the page.');
            } finally {
                setIsLoadingFilters(false);
            }
        };
        fetchFilterData();
    }, []);

    const validateInputs = () => {
        if (!startDate || !endDate) {
            setFilterError("Both start and end dates are required.");
            return false;
        }
        const start = parseISO(startDate);
        const end = parseISO(endDate);
        if (isAfter(start, end)) {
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
                start_date: startDate,
                end_date: endDate,
                branch_id: selectedBranch !== 'all' ? parseInt(selectedBranch) : undefined,
            };

            const result = await getDailyPOSReconciliation(filters);

            if ('error' in result) {
                const details = (result as ApiError).details;
                throw new Error(`Reconciliation Error: ${result.error}${details ? ` (${details})` : ''}`);
            }

            setReportData(result as DailyPOSReconciliationReport);

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
            setError(`Failed to generate report: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedBranch]);

    useEffect(() => {
        if (!isLoadingFilters) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingFilters]);
    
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
                    <h1 className="text-3xl font-bold">Daily POS Reconciliation</h1>
                    <p className="text-muted-foreground mt-2">
                        Detailed breakdown of payments received, grouped by day, branch, and payment method.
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
                    
                    <div className="flex-1 min-w-[180px]">
                        <label className="text-sm font-medium block mb-2">Branch</label>
                        <Select 
                            value={selectedBranch} 
                            onValueChange={setSelectedBranch} 
                            disabled={isLoading}
                        >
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

                    <div>
                        <Button
                            onClick={handleGenerateReport}
                            disabled={isLoading}
                            className="min-w-[150px]"
                        >
                            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                            {isLoading ? 'Loading...' : 'Refresh'}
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
                    <p className="mt-2">Loading reconciliation data...</p>
                </div>
            )}
            
            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}
            
            {!isLoading && !error && reportData && (
                <div className="space-y-6">
                    <Card className="bg-primary/10 dark:bg-primary/20">
                        <CardHeader>
                            <CardTitle className="flex items-center text-primary">
                                <Banknote className="h-6 w-6 mr-3" />
                                Grand Total Received
                            </CardTitle>
                            <CardDescription>
                                Total amount received across all days and branches in the selected period.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-4xl font-bold text-primary">
                                {formatCurrency(reportData.grand_total_received)}
                            </p>
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        <h2 className="text-2xl font-semibold">Daily Breakdown</h2>
                        {reportData.daily_breakdown.length > 0 ? (
                            reportData.daily_breakdown.map((day, index) => (
                                <DailyBreakdownCard day={day} key={index} />
                            ))
                        ) : (
                            <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>No payment data found for the selected period.</AlertDescription>
                            </Alert>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}