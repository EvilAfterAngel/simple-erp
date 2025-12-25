'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, AlertCircle, ArrowLeft, Search, Package, Warehouse, Calendar, RefreshCw, X, TrendingUp, TrendingDown, FileText } from 'lucide-react';
import { format, subDays, isAfter, parseISO } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils/utils';
import { toast } from 'sonner';

import { getStockAuditTrail } from "@/app/(protected)/Accounts/reports/actions/actions";
import { getAllProducts, getProducts } from '@/app/(protected)/Inventory/product-catalogs/actions/products';
import { getAllWarehouses } from '@/app/(protected)/Settings/warehouse/actions/Warehouseactions';
import type { Product } from '@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType';
import type { Warehouse as WarehouseType } from '@/app/(protected)/Settings/warehouse/types/WarehouseTypes';
import { ApiError, StockAuditTrailReport, StockMovementDetail } from '@/app/(protected)/Accounts/reports/types/Types';

// ===================================================================
// Stock Movement Detail Table
// ===================================================================

const MovementTable = ({ movements, productName }: { movements: StockMovementDetail[], productName: string }) => {
    const getMovementColor = (type: string, change: number) => {
        const typeLower = type.toLowerCase();
        if (change > 0) return 'bg-green-50/50 dark:bg-green-950/20';
        if (change < 0) return 'bg-red-50/50 dark:bg-red-950/20';
        return '';
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center">
                        <FileText className="h-5 w-5 mr-2" />
                        Inventory Movement History
                    </CardTitle>
                    <CardDescription>Chronological log of stock changes for {productName}</CardDescription>
                </div>
                <Badge variant="outline">
                    {movements.length} movements
                </Badge>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader className="bg-secondary/50">
                        <TableRow>
                            <TableHead>Date/Time</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Warehouse</TableHead>
                            <TableHead className="text-right">Qty Change</TableHead>
                            <TableHead className="text-right">Unit Cost</TableHead>
                            <TableHead className="text-right">Value Impact</TableHead>
                            <TableHead className="text-right">Running Stock</TableHead>
                            <TableHead>Reference / User</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {movements.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                    No stock movements recorded in the selected period.
                                </TableCell>
                            </TableRow>
                        ) : (
                            movements.map((item, index) => (
                                <TableRow key={index} className={getMovementColor(item.movement_type, item.quantity_change)}>
                                    <TableCell className="whitespace-nowrap font-medium">
                                        {formatDateTime(item.date_time)}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={item.quantity_change > 0 ? "default" : item.quantity_change < 0 ? "destructive" : "outline"}
                                            className="text-xs"
                                        >
                                            {item.movement_type}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>{item.warehouse}</TableCell>
                                    <TableCell className={`text-right font-semibold ${item.quantity_change > 0 ? 'text-green-600' : item.quantity_change < 0 ? 'text-red-600' : ''}`}>
                                        {item.quantity_change > 0 ? '+' : ''}{item.quantity_change.toLocaleString()}
                                    </TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.unit_value)}</TableCell>
                                    <TableCell className={`text-right font-semibold ${item.total_value_impact >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {formatCurrency(Math.abs(item.total_value_impact))}
                                    </TableCell>
                                    <TableCell className="text-right font-bold">{item.running_period_quantity.toLocaleString()}</TableCell>
                                    <TableCell>
                                        <p className="truncate max-w-[150px] font-medium">{item.reference}</p>
                                        <p className="text-xs text-muted-foreground">{item.user || 'System'}</p>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};

// ===================================================================
// MAIN PAGE COMPONENT
// ===================================================================
export default function StockAuditTrailPage() {
    // State for report data
    const [reportData, setReportData] = useState<StockAuditTrailReport | null>(null);

    // State for UI and filters
    const [warehouses, setWarehouses] = useState<WarehouseType[]>([]);
    const [products, setProducts] = useState<Product[]>([]);

    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingFilters, setIsLoadingFilters] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);

    // Filter states
    const [startDate, setStartDate] = useState<string>(''); // Nullable filter
    const [endDate, setEndDate] = useState<string>('');     // Nullable filter
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');

    // Product Search/Selection states
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [productSearchResults, setProductSearchResults] = useState<Product[]>([]);
    const [isProductSearching, setIsProductSearching] = useState(false);
    const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
    const [selectedProductData, setSelectedProductData] = useState<Product | null>(null);

    // 1. Fetch filter data (Warehouses and Products list for initial load)
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingFilters(true);
            try {
                const [warehousesData, productsData] = await Promise.all([
                    getAllWarehouses(),
                    getProducts({ page_size: 1000 })
                ]);
                setWarehouses(Array.isArray(warehousesData) ? warehousesData : []);
                setProducts(Array.isArray(productsData) ? productsData : []);
            } catch (err) {
                console.error('Failed to load filter data:', err);
                setError('Failed to load warehouse/product data. Please refresh the page.');
            } finally {
                setIsLoadingFilters(false);
            }
        };
        fetchFilterData();
    }, []);

    // 2. Product Search Logic
    useEffect(() => {
        const fetchProductSearch = async () => {
            if (productSearchTerm.trim().length < 2 || selectedProductId !== null) {
                setProductSearchResults([]);
                return;
            }
            setIsProductSearching(true);
            try {
                const response = await getProducts({ search: productSearchTerm, page_size: 10 });
                setProductSearchResults(response.results);
            } catch (err) {
                toast.error("Could not fetch product search results.");
            } finally {
                setIsProductSearching(false);
            }
        };

        const debounceTimer = setTimeout(() => {
            fetchProductSearch();
        }, 300);

        return () => clearTimeout(debounceTimer);
    }, [productSearchTerm, selectedProductId]);

    // 3. Validation Logic
    const validateInputs = () => {
        if (selectedProductId === null) {
            setFilterError("You must select a product to generate the audit trail.");
            return false;
        }

        // Date validation (optional)
        if (startDate && endDate) {
            const start = parseISO(startDate);
            const end = parseISO(endDate);
            if (isAfter(start, end)) {
                setFilterError("Start date cannot be after end date.");
                return false;
            }
        }

        setFilterError(null);
        return true;
    };

    // 4. Main function to generate report
    const handleGenerateReport = useCallback(async () => {
        if (!validateInputs() || selectedProductId === null) {
            return;
        }

        setIsLoading(true);
        setError(null);
        setReportData(null);

        const warehouseIdValue = selectedWarehouse !== 'all' ? parseInt(selectedWarehouse) : undefined;

        try {
            // Send dates in YYYY-MM-DD format only (no timezone)
            const filters = {
                product_id: selectedProductId,
                warehouse_id: warehouseIdValue,
                start_date: startDate || undefined,
                end_date: endDate || undefined,
            };

            console.log('Sending filters (debug):', filters); // Debug log

            const result = await getStockAuditTrail(filters);

            if ('error' in result) {
                const details = (result as ApiError).details;
                throw new Error(`Stock Audit Trail Error: ${result.error}${details ? ` (${details})` : ''}`);
            }

            setReportData(result as StockAuditTrailReport);

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
            setError(`Failed to generate report: ${errorMessage}`);
            console.error('Report generation error:', err); // Debug log
        } finally {
            setIsLoading(false);
        }
    }, [selectedProductId, selectedWarehouse, startDate, endDate]);

    // 5. Handlers for Product Selection
    const handleProductSelect = (product: Product) => {
        setSelectedProductId(product.id);
        setSelectedProductData(product);
        setProductSearchTerm(product.product_name);
        setProductSearchResults([]);
    };

    const handleClearSelection = () => {
        setSelectedProductId(null);
        setSelectedProductData(null);
        setProductSearchTerm('');
        setProductSearchResults([]);
        setReportData(null);
    };

    const handleQuickDateRange = (days: number) => {
        const today = new Date();
        const pastDate = subDays(today, days);
        setEndDate(formatDate(today, 'yyyy-MM-dd'));
        setStartDate(formatDate(pastDate, 'yyyy-MM-dd'));
    };

    const quickStatsCards = reportData ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-blue-50/50 dark:bg-blue-950/20">
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center">
                        <Package className="h-4 w-4 mr-2" />
                        Current Physical Stock
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                        {reportData.current_physical_stock.toLocaleString()}
                    </div>
                    <p className="text-xs text-muted-foreground">Units in selected location(s)</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center">
                        <TrendingUp className="h-4 w-4 mr-2" />
                        Net Change (Period)
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className={`text-2xl font-bold ${reportData.total_net_change_in_period >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {reportData.total_net_change_in_period > 0 ? '+' : ''}
                        {reportData.total_net_change_in_period.toLocaleString()}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Change between {reportData.audit_start_date ? formatDate(reportData.audit_start_date, 'PPP') : 'N/A'} and {reportData.audit_end_date ? formatDate(reportData.audit_end_date, 'PPP') : 'N/A'}
                    </p>
                </CardContent>
            </Card>
            <Card className="bg-green-50/50 dark:bg-green-950/20">
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">
                        Total Inflow Movements
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-green-600">
                        {reportData.movements.filter(m => m.quantity_change > 0).length}
                    </div>
                    <p className="text-xs text-muted-foreground">Purchases, transfers in, adjustments</p>
                </CardContent>
            </Card>
            <Card className="bg-red-50/50 dark:bg-red-950/20">
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">
                        Total Outflow Movements
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-red-600">
                        {reportData.movements.filter(m => m.quantity_change < 0).length}
                    </div>
                    <p className="text-xs text-muted-foreground">Sales, transfers out, shrinkage</p>
                </CardContent>
            </Card>
        </div>
    ) : null;

    if (isLoadingFilters) {
        return (
            <div className="container mx-auto py-6 space-y-6">
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <p className="mt-2 text-foreground/80">Loading filter data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 space-y-6">

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Stock Audit Trail</h1>
                    <p className="text-muted-foreground mt-2">
                        Detailed, chronological log of all inventory movements for a single product.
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
                <CardContent className="pt-6">
                    <div className="flex flex-wrap items-end gap-4">
                        {/* Product Search */}
                        <div className="flex-1 min-w-[250px]">
                            <label className="text-sm font-medium block mb-2">Product Search (Required)</label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search by product name or SKU..."
                                    value={selectedProductData ? selectedProductData.product_name : productSearchTerm}
                                    onChange={(e) => {
                                        setProductSearchTerm(e.target.value);
                                        if (selectedProductId) handleClearSelection();
                                    }}
                                    autoComplete="off"
                                    className="pl-10 pr-12"
                                    readOnly={!!selectedProductId}
                                />

                                {selectedProductData && (
                                    <Badge
                                        variant="secondary"
                                        className="absolute right-2 top-1/2 transform -translate-y-1/2 cursor-pointer transition-all"
                                        onClick={handleClearSelection}
                                    >
                                        {selectedProductData.product_sku} <X className="ml-1 h-3 w-3" />
                                    </Badge>
                                )}
                            </div>

                            {productSearchTerm && !selectedProductId && (
                                <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                    {isProductSearching ? (
                                        <div className="p-3 flex items-center justify-center text-muted-foreground">
                                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                            Searching...
                                        </div>
                                    ) : productSearchResults.length > 0 ? (
                                        productSearchResults.map((p) => (
                                            <div
                                                key={p.id}
                                                className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                                onClick={() => handleProductSelect(p)}
                                            >
                                                <p className="font-medium">{p.product_name}</p>
                                                <p className="text-sm text-muted-foreground">SKU: {p.product_sku}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="p-3 text-muted-foreground text-center">No products found.</p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Warehouse Filter */}
                        <div className="flex-1 min-w-[180px]">
                            <label className="text-sm font-medium block mb-2">Warehouse</label>
                            <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse} disabled={isLoading}>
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

                        {/* Date Range */}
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
                            <label className="text-sm font-medium block mb-2">Quick Actions</label>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleQuickDateRange(30)}
                                >
                                    Last 30 Days
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleQuickDateRange(90)}
                                >
                                    Last Quarter
                                </Button>
                            </div>
                        </div>

                        <div>
                            <Button
                                onClick={handleGenerateReport}
                                disabled={isLoading || selectedProductId === null}
                                className="min-w-[150px]"
                            >
                                {isLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                )}
                                {isLoading ? 'Loading...' : 'Generate Report'}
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

            {/* Quick Stats */}
            {!isLoading && !error && reportData && quickStatsCards}

            {/* Display Area */}
            {isLoading && (
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                    <p className="mt-2 text-muted-foreground">Retrieving historical movements...</p>
                </div>
            )}

            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {!isLoading && !error && reportData && reportData.movements.length > 0 && (
                <MovementTable
                    movements={reportData.movements}
                    productName={selectedProductData?.product_name || 'Selected Product'}
                />
            )}

            {!isLoading && !error && reportData && reportData.movements.length === 0 && (
                <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>No audit trail records found for this product in the selected period/warehouse.</AlertDescription>
                </Alert>
            )}

            {!isLoading && !error && !reportData && selectedProductId === null && (
                <div className="text-center py-12 text-muted-foreground">
                    <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Select a product to generate the Stock Audit Trail.</p>
                </div>
            )}
        </div>
    );
}