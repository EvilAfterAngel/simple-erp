// app/(protected)/Accounts/features/reports/pages/InventoryReportPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, subDays, isAfter, parseISO, differenceInDays } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertCircle, ArrowLeft, RefreshCw, Package, Package2, AlertTriangle, Calendar, Download } from "lucide-react";

// Types
import { StockAuditTrailReport, StockMovementDetail } from "../../types/account-types";

// Actions
import { getStockAuditTrail, getInventoryValuation, getInventoryTurnover, getLowStockDetailed, getAgedInventory } from "../../actions/account-actions";
import { getAllProducts } from "@/app/(protected)/Inventory/product-catalogs/actions/products";
import { getAllWarehouses } from "@/app/(protected)/Settings/warehouse/actions/Warehouseactions";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-BD", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-BD", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

export default function InventoryReportPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [activeTab, setActiveTab] = useState<string>("valuation");
    const [valuation, setValuation] = useState<any>(null);
    const [stockAudit, setStockAudit] = useState<StockAuditTrailReport | null>(null);
    const [lowStockItems, setLowStockItems] = useState<any[]>([]);
    const [agedInventory, setAgedInventory] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingFilters, setIsLoadingFilters] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);

    // Stock Audit filters
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), "yyyy-MM-dd"));
    const [endDate, setEndDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
    const [selectedProduct, setSelectedProduct] = useState<string>("");
    const [selectedProductData, setSelectedProductData] = useState<any>(null);
    const [productSearchTerm, setProductSearchTerm] = useState("");
    const [productSearchResults, setProductSearchResults] = useState<any[]>([]);
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>("all");

    const canView = can("view_report");

    // Fetch products and warehouses
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingFilters(true);
            try {
                const [productsData, warehousesData] = await Promise.all([getAllProducts(), getAllWarehouses()]);
                setProducts(Array.isArray(productsData) ? productsData : []);
                setWarehouses(Array.isArray(warehousesData) ? warehousesData : []);
            } catch (err) {
                setError("Failed to load filter data");
            } finally {
                setIsLoadingFilters(false);
            }
        };
        fetchFilterData();
    }, []);

    // Product search
    useEffect(() => {
        if (productSearchTerm.trim().length < 2 || selectedProduct) {
            setProductSearchResults([]);
            return;
        }
        const filtered = products.filter(
            (p) =>
                p.product_name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
                p.product_sku.toLowerCase().includes(productSearchTerm.toLowerCase())
        );
        setProductSearchResults(filtered.slice(0, 10));
    }, [productSearchTerm, products, selectedProduct]);

    const fetchValuation = useCallback(async () => {
        setIsLoading(true);
        try {
            const result = await getInventoryValuation(selectedWarehouse !== "all" ? parseInt(selectedWarehouse) : undefined);
            if ("error" in result) throw new Error(result.error);
            setValuation(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load inventory valuation");
        } finally {
            setIsLoading(false);
        }
    }, [selectedWarehouse]);

    const fetchStockAudit = useCallback(async () => {
        if (!selectedProduct) {
            setFilterError("Please select a product");
            return false;
        }
        if (startDate && endDate && isAfter(parseISO(startDate), parseISO(endDate))) {
            setFilterError("Start date cannot be after end date");
            return false;
        }
        setFilterError(null);
        setIsLoading(true);
        try {
            const result = await getStockAuditTrail({
                product_id: parseInt(selectedProduct),
                warehouse_id: selectedWarehouse !== "all" ? parseInt(selectedWarehouse) : undefined,
                start_date: startDate || undefined,
                end_date: endDate || undefined,
            });
            if ("error" in result) throw new Error(result.error);
            setStockAudit(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load stock audit");
        } finally {
            setIsLoading(false);
        }
        return true;
    }, [selectedProduct, selectedWarehouse, startDate, endDate]);

    const fetchLowStock = useCallback(async () => {
        setIsLoading(true);
        try {
            const result = await getLowStockDetailed();
            if ("error" in result) throw new Error(result.error);
            setLowStockItems(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load low stock items");
        } finally {
            setIsLoading(false);
        }
    }, []);

    const fetchAgedInventory = useCallback(async () => {
        setIsLoading(true);
        try {
            const result = await getAgedInventory();
            if ("error" in result) throw new Error(result.error);
            setAgedInventory(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load aged inventory");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isLoadingFilters && canView) {
            if (activeTab === "valuation") fetchValuation();
            else if (activeTab === "low-stock") fetchLowStock();
            else if (activeTab === "aged-inventory") fetchAgedInventory();
        }
    }, [activeTab, isLoadingFilters, canView, fetchValuation, fetchLowStock, fetchAgedInventory]);

    const handleProductSelect = (product: any) => {
        setSelectedProduct(product.id.toString());
        setSelectedProductData(product);
        setProductSearchTerm(product.product_name);
        setProductSearchResults([]);
    };

    const handleClearProduct = () => {
        setSelectedProduct("");
        setSelectedProductData(null);
        setProductSearchTerm("");
        setStockAudit(null);
    };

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

    if (isLoadingFilters) {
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
                    <h2 className="text-2xl font-bold">Inventory Reports</h2>
                    <p className="text-muted-foreground text-sm">Analyze inventory valuation, stock movements, and aging</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleExport} disabled={isLoading}>
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-4 mb-6">
                    <TabsTrigger value="valuation" className="flex items-center gap-2">
                        <Package className="h-4 w-4" /> Inventory Valuation
                    </TabsTrigger>
                    <TabsTrigger value="stock-audit" className="flex items-center gap-2">
                        <Package2 className="h-4 w-4" /> Stock Audit Trail
                    </TabsTrigger>
                    <TabsTrigger value="low-stock" className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4" /> Low Stock Alerts
                    </TabsTrigger>
                    <TabsTrigger value="aged-inventory" className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" /> Aged Inventory
                    </TabsTrigger>
                </TabsList>

                {/* Inventory Valuation Tab */}
                <TabsContent value="valuation">
                    <Card className="mb-6">
                        <CardHeader>
                            <CardTitle>Filters</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap items-end gap-4">
                                <div className="flex-1 min-w-[200px]">
                                    <label className="text-sm font-medium block mb-2">Warehouse</label>
                                    <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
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
                                <Button onClick={fetchValuation} disabled={isLoading}>
                                    <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                                    Refresh
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {isLoading && (
                        <div className="text-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                            <p className="mt-2">Loading valuation data...</p>
                        </div>
                    )}

                    {error && !isLoading && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!isLoading && !error && valuation && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Card className="bg-primary/5">
                                <CardHeader>
                                    <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-4xl font-bold text-primary">{formatCurrency(valuation.total_value)}</div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-medium">Total Units in Stock</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-4xl font-bold">{valuation.total_units.toLocaleString()}</div>
                                </CardContent>
                            </Card>
                            <div className="col-span-2">
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Valuation Details</CardTitle>
                                        <CardDescription>Generated at {formatDateTime(valuation.generated_at)}</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-4 border rounded-lg">
                                                <p className="text-sm text-muted-foreground">Average Value per Unit</p>
                                                <p className="text-xl font-bold">
                                                    {valuation.total_units > 0 ? formatCurrency(valuation.total_value / valuation.total_units) : formatCurrency(0)}
                                                </p>
                                            </div>
                                            <div className="p-4 border rounded-lg">
                                                <p className="text-sm text-muted-foreground">Warehouse</p>
                                                <p className="text-xl font-bold">{valuation.warehouse_id ? warehouses.find((w) => w.id === valuation.warehouse_id)?.warehouse_name : "All Warehouses"}</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    )}
                </TabsContent>

                {/* Stock Audit Trail Tab */}
                <TabsContent value="stock-audit">
                    <Card className="mb-6">
                        <CardHeader>
                            <CardTitle>Filters</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap items-end gap-4">
                                <div className="flex-1 min-w-[250px]">
                                    <label className="text-sm font-medium block mb-2">Product (Required)</label>
                                    <div className="relative">
                                        <Input
                                            placeholder="Search by product name or SKU..."
                                            value={selectedProductData ? selectedProductData.product_name : productSearchTerm}
                                            onChange={(e) => {
                                                setProductSearchTerm(e.target.value);
                                                if (selectedProduct) handleClearProduct();
                                            }}
                                            className="pr-12"
                                            readOnly={!!selectedProduct}
                                        />
                                        {selectedProductData && (
                                            <Badge
                                                variant="secondary"
                                                className="absolute right-2 top-1/2 transform -translate-y-1/2 cursor-pointer"
                                                onClick={handleClearProduct}
                                            >
                                                {selectedProductData.product_sku} <AlertCircle className="ml-1 h-3 w-3" />
                                            </Badge>
                                        )}
                                        {productSearchTerm && !selectedProduct && productSearchResults.length > 0 && (
                                            <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                                {productSearchResults.map((product) => (
                                                    <div
                                                        key={product.id}
                                                        className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                                        onClick={() => handleProductSelect(product)}
                                                    >
                                                        <p className="font-medium">{product.product_name}</p>
                                                        <p className="text-sm text-muted-foreground">SKU: {product.product_sku}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex-1 min-w-[180px]">
                                    <label className="text-sm font-medium block mb-2">Warehouse</label>
                                    <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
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
                                <div className="flex-1 min-w-[180px]">
                                    <label className="text-sm font-medium block mb-2">Start Date</label>
                                    <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                                </div>
                                <div className="flex-1 min-w-[180px]">
                                    <label className="text-sm font-medium block mb-2">End Date</label>
                                    <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                                </div>
                                <Button onClick={fetchStockAudit} disabled={isLoading || !selectedProduct}>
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
                            <p className="mt-2">Retrieving historical movements...</p>
                        </div>
                    )}

                    {error && !isLoading && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!isLoading && !error && stockAudit && (
                        <div className="space-y-6">
                            {/* Quick Stats */}
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <Card className="bg-blue-50/50">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">Current Physical Stock</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-blue-700">{stockAudit.current_physical_stock.toLocaleString()}</div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">Net Change (Period)</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className={`text-2xl font-bold ${stockAudit.total_net_change_in_period >= 0 ? "text-green-600" : "text-red-600"}`}>
                                            {stockAudit.total_net_change_in_period > 0 ? "+" : ""}
                                            {stockAudit.total_net_change_in_period.toLocaleString()}
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">Product</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-lg font-bold">{stockAudit.product_name}</div>
                                        <p className="text-xs text-muted-foreground">SKU: {stockAudit.product_sku}</p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">Audit Period</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-sm font-medium">
                                            {stockAudit.audit_start_date ? formatDate(stockAudit.audit_start_date) : "Start"} -{" "}
                                            {stockAudit.audit_end_date ? formatDate(stockAudit.audit_end_date) : "End"}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Movements Table */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Inventory Movement History</CardTitle>
                                    <CardDescription>Chronological log of stock changes for {stockAudit.product_name}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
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
                                                {stockAudit.movements.length === 0 ? (
                                                    <TableRow>
                                                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                                            No stock movements recorded in the selected period.
                                                        </TableCell>
                                                    </TableRow>
                                                ) : (
                                                    stockAudit.movements.map((movement, index) => (
                                                        <TableRow key={index}>
                                                            <TableCell className="whitespace-nowrap text-xs">{formatDateTime(movement.date_time)}</TableCell>
                                                            <TableCell>
                                                                <Badge variant={movement.quantity_change > 0 ? "default" : movement.quantity_change < 0 ? "destructive" : "outline"}>
                                                                    {movement.movement_type}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell>{movement.warehouse}</TableCell>
                                                            <TableCell className={`text-right font-semibold ${movement.quantity_change > 0 ? "text-green-600" : movement.quantity_change < 0 ? "text-red-600" : ""}`}>
                                                                {movement.quantity_change > 0 ? "+" : ""}
                                                                {movement.quantity_change.toLocaleString()}
                                                            </TableCell>
                                                            <TableCell className="text-right">{formatCurrency(movement.unit_value)}</TableCell>
                                                            <TableCell className={`text-right font-semibold ${movement.total_value_impact >= 0 ? "text-green-600" : "text-red-600"}`}>
                                                                {formatCurrency(Math.abs(movement.total_value_impact))}
                                                            </TableCell>
                                                            <TableCell className="text-right font-bold">{movement.running_period_quantity.toLocaleString()}</TableCell>
                                                            <TableCell>
                                                                <p className="truncate max-w-[150px] font-medium">{movement.reference}</p>
                                                                <p className="text-xs text-muted-foreground">{movement.user || "System"}</p>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))
                                                )}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </TabsContent>

                {/* Low Stock Alerts Tab */}
                <TabsContent value="low-stock">
                    {isLoading && (
                        <div className="text-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                            <p className="mt-2">Loading low stock items...</p>
                        </div>
                    )}

                    {error && !isLoading && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!isLoading && !error && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-red-600">
                                    <AlertTriangle className="h-5 w-5" />
                                    Low Stock Alerts
                                </CardTitle>
                                <CardDescription>Products below reorder level</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {lowStockItems.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">No low stock items found.</div>
                                ) : (
                                    <div className="space-y-3">
                                        {lowStockItems.map((item) => {
                                            const percentage = (item.current_stock / item.minimum_quantity) * 100;
                                            return (
                                                <div key={item.id} className="border border-destructive/20 rounded-lg p-4 bg-destructive/5">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div>
                                                            <h4 className="font-semibold">{item.product_name}</h4>
                                                            <p className="text-sm text-muted-foreground">SKU: {item.product_sku} • {item.warehouse_name}</p>
                                                        </div>
                                                        <Badge variant="destructive">Critical</Badge>
                                                    </div>
                                                    <div className="space-y-2">
                                                        <div className="flex justify-between text-sm">
                                                            <span>Current Stock: {item.current_stock}</span>
                                                            <span>Reorder Level: {item.minimum_quantity}</span>
                                                            <span>Reorder Qty: {item.reorder_quantity}</span>
                                                            <span>Days of Supply: {item.days_of_supply} days</span>
                                                        </div>
                                                        <div className="w-full bg-secondary/50 rounded-full h-2">
                                                            <div className="bg-destructive h-2 rounded-full" style={{ width: `${Math.min(percentage, 100)}%` }} />
                                                        </div>
                                                        <div className="text-sm">
                                                            <p className="font-medium">Suggested Action: {item.suggested_action}</p>
                                                            <p className="text-muted-foreground">Last Purchase: {formatDate(item.last_purchase_date)}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>

                {/* Aged Inventory Tab */}
                <TabsContent value="aged-inventory">
                    {isLoading && (
                        <div className="text-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                            <p className="mt-2">Loading aged inventory...</p>
                        </div>
                    )}

                    {error && !isLoading && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!isLoading && !error && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Calendar className="h-5 w-5" />
                                    Aged Inventory Analysis
                                </CardTitle>
                                <CardDescription>Inventory aging by last movement date</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Product</TableHead>
                                                <TableHead>SKU</TableHead>
                                                <TableHead>Warehouse</TableHead>
                                                <TableHead>Last Movement</TableHead>
                                                <TableHead className="text-right">Current Stock</TableHead>
                                                <TableHead className="text-right">Unit Cost</TableHead>
                                                <TableHead className="text-right">Total Value</TableHead>
                                                <TableHead>Aging Category</TableHead>
                                                <TableHead>Days Since Last Sale</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {agedInventory.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                                                        No aged inventory data found.
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                agedInventory.map((item) => {
                                                    const daysSinceLastSale = differenceInDays(new Date(), parseISO(item.last_movement_date));
                                                    let agingCategory = "Fresh";
                                                    if (daysSinceLastSale > 90) agingCategory = "Stagnant";
                                                    else if (daysSinceLastSale > 60) agingCategory = "Slow Moving";
                                                    else if (daysSinceLastSale > 30) agingCategory = "Normal";

                                                    return (
                                                        <TableRow key={item.id}>
                                                            <TableCell className="font-medium">{item.product_name}</TableCell>
                                                            <TableCell>{item.product_sku}</TableCell>
                                                            <TableCell>{item.warehouse_name}</TableCell>
                                                            <TableCell>{formatDate(item.last_movement_date)}</TableCell>
                                                            <TableCell className="text-right">{item.current_stock.toLocaleString()}</TableCell>
                                                            <TableCell className="text-right">{formatCurrency(item.unit_cost)}</TableCell>
                                                            <TableCell className="text-right font-semibold">{formatCurrency(item.total_value)}</TableCell>
                                                            <TableCell>
                                                                <Badge
                                                                    variant={
                                                                        agingCategory === "Fresh"
                                                                            ? "default"
                                                                            : agingCategory === "Normal"
                                                                                ? "secondary"
                                                                                : agingCategory === "Slow Moving"
                                                                                    ? "outline"
                                                                                    : "destructive"
                                                                    }
                                                                >
                                                                    {agingCategory}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell>
                                                                <span className={daysSinceLastSale > 60 ? "text-red-600 font-semibold" : ""}>
                                                                    {daysSinceLastSale} days
                                                                </span>
                                                            </TableCell>
                                                        </TableRow>
                                                    );
                                                })
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}