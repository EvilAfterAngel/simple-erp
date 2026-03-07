'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Calendar, TrendingUp, TrendingDown, AlertCircle, ArrowLeft, Search, DollarSign, RefreshCw, Factory, BarChart3, FileText, BanknoteIcon, Receipt, Download } from 'lucide-react';
import { format, subDays, isAfter, parseISO } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

// Import permission components
import { useAuth } from '@/context/AuthContext';
import { Can } from '@/components/Can';

import { formatCurrency } from '@/lib/utils/utils';

import { getCashFlowSummary, getTaxLiabilityReport } from "@/app/(protected)/Accounts/reports/actions/actions";
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import type { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { ApiError, CashFlowReport, TaxLiabilityReport } from '@/app/(protected)/Accounts/reports/types/Types';
import Link from 'next/link';
import { toast } from 'sonner';

// ===================================================================
// Cash Flow Component
// ===================================================================
const CashFlowSummary = ({ report, onExport }: { report: CashFlowReport; onExport?: () => void }) => {
    const isPositive = report.net_cash_flow >= 0;

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center">
                        <DollarSign className="h-5 w-5 mr-2" />
                        Cash Flow Summary
                    </CardTitle>
                    <CardDescription>Movement of cash between {report.start_date} and {report.end_date}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant={isPositive ? "default" : "destructive"}>
                        {isPositive ? "Positive Cash Flow" : "Negative Cash Flow"}
                    </Badge>
                    {/* Export button with permission check */}
                    <Can perform="export_cashflowreport">
                        <Button variant="outline" size="sm" onClick={onExport}>
                            <Download className="h-4 w-4 mr-2" />
                            Export
                        </Button>
                    </Can>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card className="bg-green-50/50 dark:bg-green-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium flex items-center">
                                <TrendingUp className="h-4 w-4 mr-2 text-green-600" />
                                Total Inflow
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                                {formatCurrency(report.total_inflow)}
                            </div>
                            <p className="text-xs text-muted-foreground">Customer payments & income</p>
                        </CardContent>
                    </Card>
                    
                    <Card className="bg-red-50/50 dark:bg-red-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium flex items-center">
                                <TrendingDown className="h-4 w-4 mr-2 text-red-600" />
                                Total Outflow
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-red-700 dark:text-red-400">
                                {formatCurrency(report.total_outflow)}
                            </div>
                            <p className="text-xs text-muted-foreground">Expenses & payments</p>
                        </CardContent>
                    </Card>
                    
                    <Card className={isPositive ? "bg-primary/10 dark:bg-primary/20" : "bg-destructive/10 dark:bg-destructive/20"}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Net Cash Flow
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className={`text-2xl font-bold flex items-center gap-2 ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                {isPositive ? (
                                    <TrendingUp className="h-5 w-5" />
                                ) : (
                                    <TrendingDown className="h-5 w-5" />
                                )}
                                {formatCurrency(report.net_cash_flow)}
                            </div>
                            <p className="text-xs text-muted-foreground">Period result</p>
                        </CardContent>
                    </Card>
                    
                    <Card className="bg-blue-50/50 dark:bg-blue-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Cash Flow Margin
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                                {report.total_inflow > 0 
                                    ? `${((report.net_cash_flow / report.total_inflow) * 100).toFixed(1)}%`
                                    : "0%"
                                }
                            </div>
                            <p className="text-xs text-muted-foreground">Net vs Inflow</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Inflow Details */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center">
                                <BanknoteIcon className="h-5 w-5 mr-2 text-green-600" />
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
                                        <TableCell className="text-right font-semibold">
                                            {formatCurrency(report.details_inflow.customer_payments_received)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {report.total_inflow > 0 
                                                ? `${((report.details_inflow.customer_payments_received / report.total_inflow) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Other Income/Deposits</TableCell>
                                        <TableCell className="text-right font-semibold">
                                            {formatCurrency(report.details_inflow.other_income)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {report.total_inflow > 0 
                                                ? `${((report.details_inflow.other_income / report.total_inflow) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    {/* Outflow Details */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center">
                                <Receipt className="h-5 w-5 mr-2 text-red-600" />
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
                                        <TableCell className="text-right font-semibold">
                                            {formatCurrency(report.details_outflow.supplier_payments_made)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {report.total_outflow > 0 
                                                ? `${((report.details_outflow.supplier_payments_made / report.total_outflow) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Operating Expenses</TableCell>
                                        <TableCell className="text-right font-semibold">
                                            {formatCurrency(report.details_outflow.operating_expenses)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {report.total_outflow > 0 
                                                ? `${((report.details_outflow.operating_expenses / report.total_outflow) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Payroll Paid</TableCell>
                                        <TableCell className="text-right font-semibold">
                                            {formatCurrency(report.details_outflow.payroll_paid)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {report.total_outflow > 0 
                                                ? `${((report.details_outflow.payroll_paid / report.total_outflow) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Customer Refunds</TableCell>
                                        <TableCell className="text-right font-semibold">
                                            {formatCurrency(report.details_outflow.customer_refunds_paid)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {report.total_outflow > 0 
                                                ? `${((report.details_outflow.customer_refunds_paid / report.total_outflow) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </CardContent>
        </Card>
    );
};

// ===================================================================
// Tax Liability Component
// ===================================================================
const TaxLiabilitySummary = ({ report, onExport }: { report: TaxLiabilityReport; onExport?: () => void }) => {
    const summary = report.tax_summary;
    const isLiability = summary.net_tax_liability >= 0;
    const liabilityColor = isLiability ? 'text-red-600' : 'text-green-600';

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center">
                        <Factory className="h-5 w-5 mr-2" />
                        Tax Liability Report
                    </CardTitle>
                    <CardDescription>Tax (VAT/GST) due for the period {report.start_date} to {report.end_date}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant={isLiability ? "destructive" : "default"}>
                        {isLiability ? "Tax Payable" : "Tax Refundable"}
                    </Badge>
                    {/* Export button with permission check */}
                    <Can perform="export_taxliabilityreport">
                        <Button variant="outline" size="sm" onClick={onExport}>
                            <Download className="h-4 w-4 mr-2" />
                            Export
                        </Button>
                    </Can>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card className="bg-yellow-50/50 dark:bg-yellow-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Output Tax
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">
                                {formatCurrency(summary.total_output_tax)}
                            </div>
                            <p className="text-xs text-muted-foreground">Sales tax collected</p>
                        </CardContent>
                    </Card>
                    
                    <Card className="bg-blue-50/50 dark:bg-blue-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Input Tax
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                                {formatCurrency(summary.total_input_tax)}
                            </div>
                            <p className="text-xs text-muted-foreground">Purchase tax paid</p>
                        </CardContent>
                    </Card>
                    
                    <Card className={isLiability ? "bg-red-50/50 dark:bg-red-950/20" : "bg-green-50/50 dark:bg-green-950/20"}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Net Tax Liability
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className={`text-2xl font-bold flex items-center gap-2 ${liabilityColor}`}>
                                {isLiability ? (
                                    <TrendingUp className="h-5 w-5" />
                                ) : (
                                    <TrendingDown className="h-5 w-5" />
                                )}
                                {formatCurrency(Math.abs(summary.net_tax_liability))}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {isLiability ? 'Payable to Authority' : 'Refundable by Authority'}
                            </p>
                        </CardContent>
                    </Card>
                    
                    <Card className="bg-purple-50/50 dark:bg-purple-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Effective Tax Rate
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-purple-700 dark:text-purple-400">
                                {report.sales_breakdown.gross_sales > 0 
                                    ? `${((summary.total_output_tax / report.sales_breakdown.gross_sales) * 100).toFixed(1)}%`
                                    : "0%"
                                }
                            </div>
                            <p className="text-xs text-muted-foreground">On gross sales</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Sales Breakdown */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center">
                                <TrendingUp className="h-5 w-5 mr-2 text-yellow-600" />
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
                                        <TableCell className="text-right font-semibold">
                                            {formatCurrency(report.sales_breakdown.gross_sales)}
                                        </TableCell>
                                        <TableCell className="text-right text-yellow-600">
                                            {formatCurrency(report.sales_breakdown.vat_collected)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">VAT Collected</TableCell>
                                        <TableCell className="text-right">
                                            {report.sales_breakdown.gross_sales > 0 
                                                ? `${((report.sales_breakdown.vat_collected / report.sales_breakdown.gross_sales) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                        <TableCell className="text-right font-semibold text-yellow-700">
                                            {formatCurrency(report.sales_breakdown.vat_collected)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Other Tax Collected</TableCell>
                                        <TableCell className="text-right">
                                            {report.sales_breakdown.gross_sales > 0 
                                                ? `${((report.sales_breakdown.tax_collected / report.sales_breakdown.gross_sales) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                        <TableCell className="text-right font-semibold text-yellow-700">
                                            {formatCurrency(report.sales_breakdown.tax_collected)}
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    {/* Purchase Breakdown */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center">
                                <TrendingDown className="h-5 w-5 mr-2 text-blue-600" />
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
                                            {formatCurrency(report.purchase_breakdown.gross_purchases)}
                                        </TableCell>
                                        <TableCell className="text-right text-blue-600">
                                            {formatCurrency(report.purchase_breakdown.vat_paid)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">VAT Paid</TableCell>
                                        <TableCell className="text-right">
                                            {report.purchase_breakdown.gross_purchases > 0 
                                                ? `${((report.purchase_breakdown.vat_paid / report.purchase_breakdown.gross_purchases) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                        <TableCell className="text-right font-semibold text-blue-700">
                                            {formatCurrency(report.purchase_breakdown.vat_paid)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Other Tax Paid</TableCell>
                                        <TableCell className="text-right">
                                            {report.purchase_breakdown.gross_purchases > 0 
                                                ? `${((report.purchase_breakdown.tax_paid / report.purchase_breakdown.gross_purchases) * 100).toFixed(1)}%`
                                                : "0%"
                                            }
                                        </TableCell>
                                        <TableCell className="text-right font-semibold text-blue-700">
                                            {formatCurrency(report.purchase_breakdown.tax_paid)}
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </CardContent>
        </Card>
    );
};

// ===================================================================
// MAIN PAGE COMPONENT
// ===================================================================
export default function CashFlowTaxPage() {
    const { can, loading: authLoading } = useAuth();
    
    // Permission checks using Django codenames
    const canViewCashFlow = can('view_cashflowreport');
    const canViewTaxLiability = can('view_taxliabilityreport');
    const canExportCashFlow = can('export_cashflowreport');
    const canExportTaxLiability = can('export_taxliabilityreport');
    
    // State for report data
    const [cashFlowReport, setCashFlowReport] = useState<CashFlowReport | null>(null);
    const [taxReport, setTaxReport] = useState<TaxLiabilityReport | null>(null);

    // State for UI and filters
    const [branches, setBranches] = useState<Branch[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingBranches, setIsLoadingBranches] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);

    // Filter states
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [selectedBranch, setSelectedBranch] = useState<string>('all');
    const [activeTab, setActiveTab] = useState<string>('cash-flow');

    // Quick stats state
    const [quickStats, setQuickStats] = useState({
        totalCashFlow: 0,
        netTaxLiability: 0,
        totalInflow: 0,
        totalOutflow: 0
    });

    // Handle authentication loading state
    if (authLoading) {
        return (
            <div className="container mx-auto py-6 space-y-6">
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <p className="mt-2 text-foreground/80">Loading...</p>
                </div>
            </div>
        );
    }

    // Check if user has access to either report
    if (!canViewCashFlow && !canViewTaxLiability) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh]">
                <AlertCircle className="h-12 w-12 text-destructive mb-4" />
                <h1 className="text-xl font-bold">Access Denied</h1>
                <p className="text-muted-foreground">You do not have permission to view Financial Analysis Reports.</p>
                <Button variant="outline" className="mt-4" asChild>
                    <Link href="/Accounts/reports">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Reports
                    </Link>
                </Button>
            </div>
        );
    }

    // Fetch branches for the filter dropdown
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingBranches(true);
            try {
                const branchesData = await getAllBranches();
                setBranches(Array.isArray(branchesData) ? branchesData : []);
            } catch (err) {
                console.error('Failed to load branches:', err);
                setError('Failed to load branch data. Please refresh the page.');
            } finally {
                setIsLoadingBranches(false);
            }
        };
        fetchFilterData();
    }, []);

    // Validate dates
    const validateDates = () => {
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

    // Export handlers
    const handleExportCashFlow = () => {
        if (canExportCashFlow && cashFlowReport) {
            toast.success('Exporting cash flow report...');
            // Add export logic here
        }
    };

    const handleExportTaxLiability = () => {
        if (canExportTaxLiability && taxReport) {
            toast.success('Exporting tax liability report...');
            // Add export logic here
        }
    };

    // Main function to generate reports
    const handleGenerateReport = useCallback(async () => {
        if (!validateDates()) {
            return;
        }

        setIsLoading(true);
        setError(null);

        const branchIdValue = selectedBranch !== 'all' ? parseInt(selectedBranch) : undefined;
        
        try {
            const filters = {
                start_date: startDate,
                end_date: endDate,
                branch_id: branchIdValue,
            };
            
            // Only fetch reports the user has permission to view
            const promises = [];
            
            if (canViewCashFlow) {
                promises.push(getCashFlowSummary(filters));
            } else {
                promises.push(Promise.resolve(null));
            }
            
            if (canViewTaxLiability) {
                const taxFilters = { start_date: startDate, end_date: endDate };
                promises.push(getTaxLiabilityReport(taxFilters));
            } else {
                promises.push(Promise.resolve(null));
            }

            const [cashFlowResult, taxResult] = await Promise.all(promises);

            // Check for API errors (only if user had permission)
            if (canViewCashFlow && cashFlowResult && 'error' in cashFlowResult) {
                const details = (cashFlowResult as ApiError).details;
                throw new Error(`Cash Flow Error: ${cashFlowResult.error}${details ? ` (${details})` : ''}`);
            }
            
            if (canViewTaxLiability && taxResult && 'error' in taxResult) {
                const details = (taxResult as ApiError).details;
                throw new Error(`Tax Liability Error: ${taxResult.error}${details ? ` (${details})` : ''}`);
            }

            const cashFlow = cashFlowResult && !('error' in cashFlowResult) ? cashFlowResult as CashFlowReport : null;
            const tax = taxResult && !('error' in taxResult) ? taxResult as TaxLiabilityReport : null;

            setCashFlowReport(cashFlow);
            setTaxReport(tax);

            // Update quick stats (only with available data)
            setQuickStats({
                totalCashFlow: cashFlow?.net_cash_flow ?? 0,
                netTaxLiability: tax?.tax_summary.net_tax_liability ?? 0,
                totalInflow: cashFlow?.total_inflow ?? 0,
                totalOutflow: cashFlow?.total_outflow ?? 0
            });

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
            setError(`Failed to generate reports: ${errorMessage}`);
            setCashFlowReport(null);
            setTaxReport(null);
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedBranch, canViewCashFlow, canViewTaxLiability]);

    // Automatically generate the report on initial load
    useEffect(() => {
        if (!isLoadingBranches) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingBranches]);

    if (isLoadingBranches) {
        return (
            <div className="container mx-auto py-6 space-y-6">
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <p className="mt-2 text-foreground/80">Loading financial reports...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 space-y-6">
            
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Financial Analysis Reports</h1>
                    <p className="text-muted-foreground mt-2">
                        Comprehensive analysis of Cash Flow and Tax Liability
                    </p>
                </div>
                <Button variant="outline" size="sm" asChild>
                    <Link href="/Accounts/reports">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Reports
                    </Link>
                </Button>
            </div>

            {/* Filter Bar */}
            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-wrap items-end gap-4">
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
                        
                        {/* Only show branch filter if user has cash flow permission */}
                        {canViewCashFlow && (
                            <div className="flex-1 min-w-[180px]">
                                <label className="text-sm font-medium block mb-2">Branch (Cash Flow Only)</label>
                                <Select
                                    value={selectedBranch}
                                    onValueChange={setSelectedBranch}
                                    disabled={isLoading || isLoadingBranches}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={
                                            isLoadingBranches ? "Loading branches..." : "All Branches"
                                        } />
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
                        )}
                        
                        <div className="flex-1 min-w-[180px]">
                            <label className="text-sm font-medium block mb-2">Quick Actions</label>
                            <div className="flex gap-2">
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => {
                                        setStartDate(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
                                        setEndDate(format(new Date(), 'yyyy-MM-dd'));
                                    }}
                                >
                                    Last 30 Days
                                </Button>
                                <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => {
                                        setStartDate(format(subDays(new Date(), 90), 'yyyy-MM-dd'));
                                        setEndDate(format(new Date(), 'yyyy-MM-dd'));
                                    }}
                                >
                                    Last Quarter
                                </Button>
                            </div>
                        </div>
                        
                        <div>
                            <Button
                                onClick={handleGenerateReport}
                                disabled={isLoading || isLoadingBranches}
                                className="min-w-[120px]"
                            >
                                {isLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                )}
                                {isLoading ? 'Loading...' : 'Refresh'}
                            </Button>
                        </div>
                    </div>
                    {filterError && (
                        <Alert variant="destructive" className="mt-4">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{filterError}</AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>

            {/* Quick Stats Summary - Only show if user has permission for the data */}
            {(canViewCashFlow || canViewTaxLiability) && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {canViewCashFlow && (
                        <>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium flex items-center">
                                        <DollarSign className="h-4 w-4 mr-2" />
                                        Net Cash Flow
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className={`text-2xl font-bold ${quickStats.totalCashFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {formatCurrency(quickStats.totalCashFlow)}
                                    </div>
                                    <p className="text-xs text-muted-foreground">Selected period</p>
                                </CardContent>
                            </Card>
                            
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">
                                        Total Cash Inflow
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-green-600">
                                        {formatCurrency(quickStats.totalInflow)}
                                    </div>
                                    <p className="text-xs text-muted-foreground">Received during period</p>
                                </CardContent>
                            </Card>
                            
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">
                                        Total Cash Outflow
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-red-600">
                                        {formatCurrency(quickStats.totalOutflow)}
                                    </div>
                                    <p className="text-xs text-muted-foreground">Paid during period</p>
                                </CardContent>
                            </Card>
                        </>
                    )}
                    
                    {canViewTaxLiability && (
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium flex items-center">
                                    <Factory className="h-4 w-4 mr-2" />
                                    Net Tax Liability
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className={`text-2xl font-bold ${quickStats.netTaxLiability >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                                    {formatCurrency(Math.abs(quickStats.netTaxLiability))}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {quickStats.netTaxLiability >= 0 ? 'Payable' : 'Refundable'}
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </div>
            )}

            {/* Main Tabs - Only show tabs user has permission for */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className={`grid ${canViewCashFlow && canViewTaxLiability ? 'grid-cols-2' : 'grid-cols-1'} mb-4`}>
                    {canViewCashFlow && (
                        <TabsTrigger value="cash-flow" className="flex items-center">
                            <DollarSign className="h-4 w-4 mr-2" />
                            Cash Flow
                        </TabsTrigger>
                    )}
                    {canViewTaxLiability && (
                        <TabsTrigger value="tax-liability" className="flex items-center">
                            <Factory className="h-4 w-4 mr-2" />
                            Tax Liability
                        </TabsTrigger>
                    )}
                </TabsList>

                {/* Tab Content */}
                {canViewCashFlow && (
                    <TabsContent value="cash-flow">
                        {isLoading ? (
                            <div className="text-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                                <p className="mt-2 text-muted-foreground">Loading cash flow report...</p>
                            </div>
                        ) : error ? (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        ) : cashFlowReport === null ? (
                            <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>No cash flow data found for the selected filters.</AlertDescription>
                            </Alert>
                        ) : (
                            <CashFlowSummary report={cashFlowReport} onExport={handleExportCashFlow} />
                        )}
                    </TabsContent>
                )}
                
                {canViewTaxLiability && (
                    <TabsContent value="tax-liability">
                        {isLoading ? (
                            <div className="text-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                                <p className="mt-2 text-muted-foreground">Loading tax liability report...</p>
                            </div>
                        ) : error ? (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        ) : taxReport === null ? (
                            <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>No tax liability data found for the selected filters.</AlertDescription>
                            </Alert>
                        ) : (
                            <TaxLiabilitySummary report={taxReport} onExport={handleExportTaxLiability} />
                        )}
                    </TabsContent>
                )}
            </Tabs>
        </div>
    );
}