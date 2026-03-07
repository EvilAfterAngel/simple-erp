'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Calendar, BarChart2, Search, AlertCircle, ArrowLeft } from 'lucide-react';
import { format, subDays, isAfter, parseISO } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';

// Import utility functions
import { formatCurrency } from '@/lib/utils/utils';

// Import actions
import { getSalesSummary, getProductPerformance } from "@/app/(protected)/Accounts/reports/actions/actions";
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import type { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { ProductPerformanceReport, SalesSummaryReport, ApiError } from '@/app/(protected)/Accounts/reports/types/Types';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

// ===================================================================
// Sales Summary Component
// ===================================================================
const SalesSummary = ({ report }: { report: SalesSummaryReport }) => (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Net Sales</CardTitle>
                <span className="text-muted-foreground">$</span>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(report.net_sales)}</div>
                <p className="text-xs text-muted-foreground">
                    Gross Sales: {formatCurrency(report.total_gross_sales)}
                </p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Gross Profit</CardTitle>
                <span className="text-muted-foreground">$</span>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(report.gross_profit)}</div>
                <p className="text-xs text-muted-foreground">
                    COGS: {formatCurrency(report.cost_of_goods_sold)}
                </p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Items Sold</CardTitle>
                <BarChart2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{report.total_items_sold.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">
                    {report.total_items_returned.toLocaleString()} items returned
                </p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Returns Value</CardTitle>
                <span className="text-muted-foreground">$</span>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold text-orange-600">{formatCurrency(report.total_returns_value)}</div>
                <p className="text-xs text-muted-foreground">Value of all processed returns</p>
            </CardContent>
        </Card>
    </div>
);

// ===================================================================
// Product Performance Component
// ===================================================================
const ProductPerformance = ({ report }: { report: ProductPerformanceReport }) => (
    <Card>
        <CardHeader>
            <CardTitle>Top Performing Products</CardTitle>
            <CardDescription>Products ranked by total revenue in the selected period.</CardDescription>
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
                    {report.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                No product sales data for this period.
                            </TableCell>
                        </TableRow>
                    ) : (
                        report.map((item, index) => (
                            <TableRow key={`${item.product_sku}-${index}`}>
                                <TableCell className="font-medium">{item.product_name}</TableCell>
                                <TableCell>{item.product_sku}</TableCell>
                                <TableCell className="text-right">{item.units_sold.toLocaleString()}</TableCell>
                                <TableCell className="text-right font-semibold">
                                    {formatCurrency(item.total_revenue)} {/* Convert string to number if needed */}
                                </TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
        </CardContent>
    </Card>
);

// ===================================================================
// MAIN PAGE COMPONENT
// ===================================================================
export default function SaleReportsPage() {
    const { can, loading: authLoading } = useAuth();
    const [summaryReport, setSummaryReport] = useState<SalesSummaryReport | null>(null);
    const [productReport, setProductReport] = useState<ProductPerformanceReport | null>(null);
    const canViewReport = can('view_salereport'); 
    if (authLoading) return <Loader2 className="animate-spin" />;
    if (!canViewReport) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh]">
                <AlertCircle className="h-12 w-12 text-destructive mb-4" />
                <h1 className="text-xl font-bold">Access Denied</h1>
                <p>You do not have permission to view Sales Reports.</p>
            </div>
        );
    }
    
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

    // Fetch branches for the filter dropdown
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingBranches(true);
            setError(null);
            try {
                const branchesData = await getAllBranches();
                // Ensure branchesData is an array, or default to empty array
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

    // Main function to generate reports
    const handleGenerateReport = useCallback(async () => {
        if (!validateDates()) {
            return;
        }
        
        setIsLoading(true);
        setError(null);
        setSummaryReport(null);
        setProductReport(null);

        const branchIdValue = selectedBranch !== 'all' ? parseInt(selectedBranch) : undefined;
        
        try {
            const filters = {
                start_date: startDate,
                end_date: endDate,
                branch_id: branchIdValue,
            };

            const [summaryResult, productResult] = await Promise.all([
                getSalesSummary(filters),
                getProductPerformance(filters),
            ]);

            // Check for API errors
            if ('error' in summaryResult) {
                const details = (summaryResult as ApiError).details;
                throw new Error(`Sales Summary Error: ${summaryResult.error}${details ? ` (${details})` : ''}`);
            }
            if ('error' in productResult) {
                const details = (productResult as ApiError).details;
                throw new Error(`Product Performance Error: ${productResult.error}${details ? ` (${details})` : ''}`);
            }

            setSummaryReport(summaryResult as SalesSummaryReport);
            setProductReport(productResult as ProductPerformanceReport);

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
            setError(`Failed to generate reports: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedBranch]);
    
    // Automatically generate the report on initial load (after branches are loaded)
    useEffect(() => {
        if (!isLoadingBranches) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingBranches]);

    return (
        <div className="container mx-auto py-6 space-y-6">
            
            {/* START: Go Back Button */}
            <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                    <Link href="/Accounts/reports"> {/* Target route: /Report/dashboard */}
                        <span className="flex items-center">
                            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                        </span>
                    </Link>
                </Button>
            </div>
            {/* END: Go Back Button */}

            <div className="space-y-2">
                <h1 className="text-2xl font-bold">Sales & Performance Reports</h1>
                <p className="text-muted-foreground">
                    Analyze sales trends, gross profit, and top-performing products for any period.
                </p>
            </div>
          
            {/* Filter Controls */}
            <Card>
                <CardHeader>
                    <CardTitle>Report Filters</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap items-end gap-4">
                    <div className="flex-1 min-w-[180px]">
                        <label className="text-sm font-medium block mb-2">Start Date</label>
                        <Input 
                            type="date" 
                            value={startDate} 
                            onChange={(e) => setStartDate(e.target.value)} 
                        />
                    </div>
                    <div className="flex-1 min-w-[180px]">
                        <label className="text-sm font-medium block mb-2">End Date</label>
                        <Input 
                            type="date" 
                            value={endDate} 
                            onChange={(e) => setEndDate(e.target.value)} 
                        />
                    </div>
                    <div className="flex-1 min-w-[180px]">
                        <label className="text-sm font-medium block mb-2">Branch</label>
                        <Select 
                            value={selectedBranch} 
                            onValueChange={setSelectedBranch}
                            disabled={isLoadingBranches}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder={
                                    isLoadingBranches ? "Loading branches..." : "Filter by Branch"
                                } />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Branches</SelectItem>
                                {branches.map((branch) => (
                                    <SelectItem 
                                        key={branch.id} 
                                        value={String(branch.id)}
                                    >
                                        {branch.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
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
                                <Search className="mr-2 h-4 w-4" />
                            )}
                            {isLoading ? 'Loading...' : 'Apply'}
                        </Button>
                    </div>
                </CardContent>
                {filterError && (
                    <div className="px-6 pb-4">
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{filterError}</AlertDescription>
                        </Alert>
                    </div>
                )}
            </Card>

            {/* Display Area */}
            {isLoading && (
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                    <p className="mt-2 text-muted-foreground">Generating live reports...</p>
                </div>
            )}
            
            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}
            
            {!isLoading && !error && (
                <div className="space-y-6">
                    {summaryReport && <SalesSummary report={summaryReport} />}
                    {productReport && <ProductPerformance report={productReport} />}
                    
                    {!summaryReport && !productReport && (
                        <div className="text-center py-12 text-muted-foreground">
                            <p>No report data available for the selected filters.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}