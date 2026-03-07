'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, AlertCircle, ArrowLeft, RefreshCw, PackageX, Layers, Calendar, Download } from 'lucide-react';
import { format, subDays, isAfter, parseISO } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Link from 'next/link';
import { formatCurrency, formatDate } from '@/lib/utils/utils';
import { toast } from 'sonner';

// Import permission components
import { useAuth } from '@/context/AuthContext';
import { Can } from '@/components/Can';

import { getDamagedProducts } from "@/app/(protected)/Accounts/reports/actions/actions";
import { getAllWarehouses } from '@/app/(protected)/Settings/warehouse/actions/Warehouseactions';
import { Warehouse } from '@/app/(protected)/Settings/warehouse/types/WarehouseTypes';
import { ApiError, DamagedProductSummary } from '@/app/(protected)/Accounts/reports/types/Types';

// ===================================================================
// Damaged Products Summary Display Component
// ===================================================================
const DamagedProductsSummaryComponent = ({ report, onExport }: { 
  report: DamagedProductSummary,
  onExport?: () => void 
}) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between">
            <div>
                <CardTitle className="flex items-center gap-2">
                    <PackageX className="h-5 w-5 text-destructive" />
                    Damaged Products Summary
                </CardTitle>
                <CardDescription>
                    Summary of inventory recorded as damaged between {report.start_date} and {report.end_date}.
                </CardDescription>
            </div>
            
            {/* Export button with permission check */}
            <Can perform="export_damagedproducts">
                <Button variant="outline" size="sm" onClick={onExport}>
                    <Download className="h-4 w-4 mr-2" />
                    Export
                </Button>
            </Can>
        </CardHeader>
        <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-red-50/50 dark:bg-red-950/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center">
                            <PackageX className="h-4 w-4 mr-2 text-red-700" />
                            Total Quantity Damaged
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-4xl font-bold text-red-700 dark:text-red-400">
                            {report.total_quantity_damaged.toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Total units reported as damaged</p>
                    </CardContent>
                </Card>
                
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center">
                            <Layers className="h-4 w-4 mr-2" />
                            Distinct Products Affected
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-4xl font-bold">
                            {report.distinct_products_damaged.toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Number of unique SKUs with damages</p>
                    </CardContent>
                </Card>
            </div>
        </CardContent>
    </Card>
);

// ===================================================================
// MAIN PAGE COMPONENT
// ===================================================================
export default function DamagedProductsPage() {
    const { can, loading: authLoading } = useAuth();
    
    // Permission checks using Django codenames
    const canViewReport = can('view_damagedproducts');
    const canExportReport = can('export_damagedproducts');
    
    // State for report data
    const [reportData, setReportData] = useState<DamagedProductSummary | null>(null);

    // State for UI and filters
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingFilters, setIsLoadingFilters] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);

    // Filter states
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');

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

    // Handle access denied
    if (!canViewReport) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh]">
                <AlertCircle className="h-12 w-12 text-destructive mb-4" />
                <h1 className="text-xl font-bold">Access Denied</h1>
                <p className="text-muted-foreground">You do not have permission to view Damaged Products reports.</p>
                <Button variant="outline" className="mt-4" asChild>
                    <Link href="/Accounts/reports">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Reports
                    </Link>
                </Button>
            </div>
        );
    }
    
    // Fetch warehouses for the filter dropdown
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingFilters(true);
            try {
                const warehousesData = await getAllWarehouses();
                setWarehouses(Array.isArray(warehousesData) ? warehousesData : []);
            } catch (err) {
                setError('Failed to load warehouse data. Please refresh the page.');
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
                start_date: startDate,
                end_date: endDate,
                warehouse_id: selectedWarehouse !== 'all' ? parseInt(selectedWarehouse) : undefined,
            };

            const result = await getDamagedProducts(filters);

            if ('error' in result) {
                throw new Error(`Damaged Products Error: ${result.error}`);
            }

            setReportData(result as DamagedProductSummary);

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedWarehouse]);

    const handleExport = () => {
        if (canExportReport && reportData) {
            // Add your export logic here
            toast.success('Exporting damaged products report...');
            // You might want to call an API endpoint that returns CSV/Excel
            // or generate a downloadable file client-side
        }
    };

    // Automatically generate the report on initial load
    useEffect(() => {
        if (!isLoadingFilters && canViewReport) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingFilters, canViewReport]);
    
    if (isLoadingFilters) {
        return (
            <div className="container mx-auto py-6 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                <p className="mt-2 text-foreground/80">Loading filter data...</p>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 space-y-6">
            
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Damaged Products Report</h1>
                    <p className="text-muted-foreground mt-2">
                        Analyze inventory loss due to damaged goods over a specific period.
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
                    
                    <div className="flex-1 min-w-[200px]">
                        <label className="text-sm font-medium block mb-2">Warehouse (Optional)</label>
                        <Select 
                            value={selectedWarehouse} 
                            onValueChange={setSelectedWarehouse} 
                            disabled={isLoading}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="All Warehouses" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Warehouses</SelectItem>
                                {warehouses.map((warehouse) => (
                                    <SelectItem key={warehouse.id} value={String(warehouse.id)}>
                                        {warehouse.warehouse_name}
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
                            {isLoading ? 'Loading...' : 'Generate'}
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
                    <p className="mt-2">Analyzing damage reports...</p>
                </div>
            )}
            
            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}
            
            {!isLoading && !error && reportData && (
                <DamagedProductsSummaryComponent 
                    report={reportData} 
                    onExport={canExportReport ? handleExport : undefined}
                />
            )}

            {!isLoading && !error && !reportData && (
                 <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>No damaged product data found for the selected filters.</AlertDescription>
                </Alert>
            )}
        </div>
    );
}