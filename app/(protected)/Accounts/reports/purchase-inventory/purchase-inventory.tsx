'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Loader2, Calendar, Package, AlertCircle, ArrowLeft, TrendingUp, 
  AlertTriangle, Factory, FileText, ListFilter, Download, Search, 
  BarChart3, Package2, Truck, Box, RotateCcw, Eye,
  RefreshCcw
} from 'lucide-react';
import { format, subDays, isAfter, parseISO, differenceInDays } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

// Import permission components
import { useAuth } from '@/context/AuthContext';
import { Can } from '@/components/Can';

// Import utility functions
import { formatCurrency, formatDate } from '@/lib/utils/utils';

// Import actions
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import Link from 'next/link';
import { Branch } from '../../../Settings/branch/types/branchtypes';
import { Supplier } from '../../../Inventory/supplier/types/SupplierTypes';
import { Product } from '../../../Inventory/product-catalogs/ProductTypes/ProductType';
import { Warehouse } from '@/app/(protected)/Settings/warehouse/types/WarehouseTypes';
import { getAllSuppliers } from '../../../Inventory/supplier/actions/Supplieractions';
import { getAllWarehouses } from '../../../Settings/warehouse/actions/Warehouseactions';
import { getAllProducts } from '../../../Inventory/product-catalogs/actions/products';
import { generateLiveReport, getAgedInventory, getInventoryByCategory, getLowStockDetailed, getPurchaseOrderDetailed, getStockMovementSummary, getSupplierPerformance } from '../actions/actions';

// ===================================================================
// 1. DETAILED PURCHASE ORDER LISTING
// ===================================================================
const PurchaseOrderList = ({ data }: { data: any[] }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between">
      <div>
        <CardTitle>Detailed Purchase Orders</CardTitle>
      </div>
      {/* Export button with permission check - using action prop */}
      <Can action="export">
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </Can>
    </CardHeader>
    <CardContent>
      <Table>
        <TableHeader className="bg-secondary/50">
          <TableRow>
            <TableHead>PO #</TableHead>
            <TableHead>Supplier</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Items</TableHead>
            <TableHead className="text-right">Total Value</TableHead>
            <TableHead className="text-right">Paid</TableHead>
            <TableHead className="text-right">Due</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((po) => (
            <TableRow key={po.id}>
              <TableCell className="font-medium">{po.order_number}</TableCell>
              <TableCell>{po.supplier_name}</TableCell>
              <TableCell>{formatDate(po.order_date)}</TableCell>
              <TableCell>
                <Badge variant={
                  po.status === 'completed' ? 'default' :
                  po.status === 'ordered' ? 'secondary' :
                  po.status === 'pending' ? 'outline' : 'destructive'
                }>
                  {po.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right">{po.item_count}</TableCell>
              <TableCell className="text-right font-semibold">{formatCurrency(po.total_value)}</TableCell>
              <TableCell className="text-right text-green-600">{formatCurrency(po.amount_paid)}</TableCell>
              <TableCell className="text-right text-orange-600">{formatCurrency(po.amount_due)}</TableCell>
              <TableCell>
                <Button variant="ghost" size="sm">
                  <Eye className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

// ===================================================================
// 2. INVENTORY STATUS BY CATEGORY
// ===================================================================
const InventoryByCategory = ({ data }: { data: any[] }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between">
      <div>
        <CardTitle className="flex items-center">
          <Package2 className="h-5 w-5 mr-2" />
          Inventory by Category
        </CardTitle>
        <CardDescription>Stock levels organized by product categories</CardDescription>
      </div>
      <Can action="export">
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </Can>
    </CardHeader>
    <CardContent>
      <div className="space-y-4">
        {data.map((category) => (
          <div key={category.id} className="border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h4 className="font-semibold">{category.name}</h4>
                <p className="text-sm text-muted-foreground">{category.product_count} products</p>
              </div>
              <Badge variant={
                category.stock_status === 'healthy' ? 'default' :
                category.stock_status === 'low' ? 'secondary' : 'destructive'
              }>
                {category.stock_status}
              </Badge>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm font-medium">Total Value</p>
                <p className="text-lg font-bold">{formatCurrency(category.total_value)}</p>
              </div>
              <div>
                <p className="text-sm font-medium">Total Units</p>
                <p className="text-lg font-bold">{category.total_units.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm font-medium">Avg. Unit Cost</p>
                <p className="text-lg font-bold">{formatCurrency(category.avg_unit_cost)}</p>
              </div>
              <div>
                <p className="text-sm font-medium">Turnover Rate</p>
                <p className="text-lg font-bold">{category.turnover_rate}%</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

// ===================================================================
// 3. SUPPLIER PERFORMANCE ANALYSIS
// ===================================================================
const SupplierPerformance = ({ data }: { data: any[] }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between">
      <div>
        <CardTitle className="flex items-center">
          <Truck className="h-5 w-5 mr-2" />
          Supplier Performance
        </CardTitle>
        <CardDescription>Analysis of supplier delivery, quality, and pricing</CardDescription>
      </div>
      <Can action="export">
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </Can>
    </CardHeader>
    <CardContent>
      <Table>
        <TableHeader className="bg-secondary/50">
          <TableRow>
            <TableHead>Supplier</TableHead>
            <TableHead>Total Orders</TableHead>
            <TableHead>Completion Rate</TableHead>
            <TableHead className="text-right">Total Spent</TableHead>
            <TableHead className="text-right">Total Units</TableHead>
            <TableHead className="text-right">Current Due</TableHead>
            <TableHead>Performance</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((supplier) => (
            <TableRow key={supplier.id}>
              <TableCell className="font-medium">{supplier.name}</TableCell>
              <TableCell>{supplier.total_orders}</TableCell>
              <TableCell>
                <div className="flex items-center">
                  <div className="w-24 bg-secondary/50 rounded-full h-2 mr-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full"
                      style={{ width: `${supplier.completion_rate}%` }}
                    />
                  </div>
                  <span>{supplier.completion_rate}%</span>
                </div>
              </TableCell>
              <TableCell className="text-right font-semibold">{formatCurrency(supplier.total_spent)}</TableCell>
              <TableCell className="text-right">{supplier.total_units.toLocaleString()}</TableCell>
              <TableCell className="text-right">
                <Badge variant={supplier.current_due > 0 ? "destructive" : "outline"}>
                  {formatCurrency(supplier.current_due)}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={
                  supplier.performance_status === 'Good' ? 'default' :
                  supplier.performance_status === 'Average' ? 'secondary' : 'destructive'
                }>
                  {supplier.performance_status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

// ===================================================================
// 4. STOCK MOVEMENT SUMMARY (ALL PRODUCTS)
// ===================================================================
const StockMovementSummary = ({ data }: { data: any[] }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between">
      <div>
        <CardTitle className="flex items-center">
          <RotateCcw className="h-5 w-5 mr-2" />
          Stock Movement Summary
        </CardTitle>
        <CardDescription>Inflow and outflow of all products</CardDescription>
      </div>
      <Can action="export">
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </Can>
    </CardHeader>
    <CardContent>
      <Table>
        <TableHeader className="bg-secondary/50">
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead>Warehouse</TableHead>
            <TableHead className="text-right">Opening Stock</TableHead>
            <TableHead className="text-right">Purchases</TableHead>
            <TableHead className="text-right">Sales</TableHead>
            <TableHead className="text-right">Adjustments</TableHead>
            <TableHead className="text-right">Closing Stock</TableHead>
            <TableHead className="text-right">Net Change</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item) => (
            <TableRow key={`${item.product_id}-${item.warehouse_id}`}>
              <TableCell className="font-medium">{item.product_name}</TableCell>
              <TableCell>{item.product_sku}</TableCell>
              <TableCell>{item.warehouse_name}</TableCell>
              <TableCell className="text-right">{item.opening_stock.toLocaleString()}</TableCell>
              <TableCell className="text-right text-green-500">+{item.purchases.toLocaleString()}</TableCell>
              <TableCell className="text-right text-destructive">-{item.sales.toLocaleString()}</TableCell>
              <TableCell className="text-right">
                <span className={item.adjustments >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {item.adjustments > 0 ? '+' : ''}{item.adjustments.toLocaleString()}
                </span>
              </TableCell>
              <TableCell className="text-right font-semibold">{item.closing_stock.toLocaleString()}</TableCell>
              <TableCell className="text-right">
                <Badge variant={
                  item.net_change > 0 ? 'default' : 
                  item.net_change < 0 ? 'destructive' : 'outline'
                }>
                  {item.net_change > 0 ? '+' : ''}{item.net_change}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

// ===================================================================
// 5. LOW STOCK ALERTS
// ===================================================================
const LowStockAlerts = ({ data }: { data: any[] }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between">
      <div>
        <CardTitle className="flex items-center text-red-600">
          <AlertTriangle className="h-5 w-5 mr-2" />
          Low Stock Alerts
        </CardTitle>
        <CardDescription>Products below reorder level</CardDescription>
      </div>
      <Can action="export">
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </Can>
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        {data.map((item) => {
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
                  <div 
                    className="bg-destructive h-2 rounded-full"
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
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
    </CardContent>
  </Card>
);

// ===================================================================
// 6. AGED INVENTORY REPORT
// ===================================================================
const AgedInventoryReport = ({ data }: { data: any[] }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between">
      <div>
        <CardTitle className="flex items-center">
          <Calendar className="h-5 w-5 mr-2" />
          Aged Inventory Analysis
        </CardTitle>
        <CardDescription>Inventory aging by last movement date</CardDescription>
      </div>
      <Can action="export">
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </Can>
    </CardHeader>
    <CardContent>
      <Table>
        <TableHeader className="bg-secondary/50">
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
          {data.map((item) => {
            const daysSinceLastSale = differenceInDays(new Date(), parseISO(item.last_movement_date));
            let agingCategory = 'Fresh';
            if (daysSinceLastSale > 90) agingCategory = 'Stagnant';
            else if (daysSinceLastSale > 60) agingCategory = 'Slow Moving';
            else if (daysSinceLastSale > 30) agingCategory = 'Normal';
            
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
                  <Badge variant={
                    agingCategory === 'Fresh' ? 'default' :
                    agingCategory === 'Normal' ? 'secondary' :
                    agingCategory === 'Slow Moving' ? 'outline' : 'destructive'
                  }>
                    {agingCategory}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className={daysSinceLastSale > 60 ? 'text-red-600 font-semibold' : ''}>
                    {daysSinceLastSale} days
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

// ===================================================================
// Type guard functions
// ===================================================================
function isPurchaseOrderReport(report: any): report is any[] {
  return Array.isArray(report) && report.length > 0 && 'order_number' in report[0];
}

// ===================================================================
// MAIN PAGE COMPONENT
// ===================================================================
export default function DetailedPurchaseInventoryReportsPage() {
  const { hasAnyGroup, loading: authLoading } = useAuth();
  
  // Permission checks using group-based approach
  const canViewReports = hasAnyGroup(['User', 'Manager', 'Admin']);
  const canViewPurchaseOrders = hasAnyGroup(['User', 'Manager', 'Admin']); // All groups can view
  const canViewInventoryCategory = hasAnyGroup(['User', 'Manager', 'Admin']);
  const canViewSupplierPerformance = hasAnyGroup(['User', 'Manager', 'Admin']);
  const canViewStockMovement = hasAnyGroup(['User', 'Manager', 'Admin']);
  const canViewLowStock = hasAnyGroup(['User', 'Manager', 'Admin']);
  const canViewAgedInventory = hasAnyGroup(['User', 'Manager', 'Admin']);
  
  // State for report data
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [inventoryByCategory, setInventoryByCategory] = useState<any[]>([]);
  const [supplierPerformance, setSupplierPerformance] = useState<any[]>([]);
  const [stockMovements, setStockMovements] = useState<any[]>([]);
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const [agedInventory, setAgedInventory] = useState<any[]>([]);
  const [quickStats, setQuickStats] = useState({
    totalPurchaseValue: 0,
    activeSuppliers: 0,
    totalInventoryValue: 0,
    criticalStockItems: 0
  });
  
  // State for UI and filters
  const [branches, setBranches] = useState<Branch[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filter states
  const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 90), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('all');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>(() => {
    // Set default tab based on permissions
    if (canViewPurchaseOrders) return 'purchase-orders';
    if (canViewInventoryCategory) return 'inventory-category';
    if (canViewSupplierPerformance) return 'supplier-performance';
    if (canViewStockMovement) return 'stock-movement';
    if (canViewLowStock) return 'low-stock';
    if (canViewAgedInventory) return 'aged-inventory';
    return 'purchase-orders';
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

  // Handle access denied
  if (!canViewReports) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h1 className="text-xl font-bold">Access Denied</h1>
        <p className="text-muted-foreground">You do not have permission to view Purchase & Inventory reports.</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/Accounts/reports">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Reports
          </Link>
        </Button>
      </div>
    );
  }

  // Fetch all dropdown data
  useEffect(() => {
    const fetchAllData = async () => {
      setIsLoadingData(true);
      setError(null);
      try {
        const [branchesData, suppliersData, warehousesData, productsData] = await Promise.all([
          getAllBranches(),
          getAllSuppliers(),
          getAllWarehouses(),
          getAllProducts()
        ]);
        
        setBranches(Array.isArray(branchesData) ? branchesData : []);
        setSuppliers(Array.isArray(suppliersData) ? suppliersData : []);
        setWarehouses(Array.isArray(warehousesData) ? warehousesData : []);
        setProducts(Array.isArray(productsData) ? productsData : []);
        
      } catch (err) {
        console.error('Failed to load filter data:', err);
        setError('Failed to load filter data. Please refresh the page.');
      } finally {
        setIsLoadingData(false);
      }
    };
    fetchAllData();
  }, []);

  // Load report data based on active tab
  const loadReportData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params: any = {
        start_date: startDate,
        end_date: endDate
      };

      if (selectedWarehouse !== 'all') {
        params.warehouse_id = parseInt(selectedWarehouse);
      }
      if (selectedSupplier !== 'all') {
        params.supplier_id = parseInt(selectedSupplier);
      }

      // Only fetch data for tabs the user has permission to view
      const promises = [];

      if (canViewPurchaseOrders && activeTab === 'purchase-orders') {
        promises.push(
          getPurchaseOrderDetailed(params)
            .then(result => ({ type: 'purchase-orders' as const, result }))
            .catch(error => ({ type: 'purchase-orders' as const, result: { error: error.message } }))
        );
      }
      
      if (canViewInventoryCategory && activeTab === 'inventory-category') {
        promises.push(
          getInventoryByCategory()
            .then(result => ({ type: 'inventory-category' as const, result }))
            .catch(error => ({ type: 'inventory-category' as const, result: { error: error.message } }))
        );
      }
      
      if (canViewSupplierPerformance && activeTab === 'supplier-performance') {
        promises.push(
          getSupplierPerformance({ start_date: startDate, end_date: endDate })
            .then(result => ({ type: 'supplier-performance' as const, result }))
            .catch(error => ({ type: 'supplier-performance' as const, result: { error: error.message } }))
        );
      }
      
      if (canViewStockMovement && activeTab === 'stock-movement') {
        promises.push(
          getStockMovementSummary(params)
            .then(result => ({ type: 'stock-movement' as const, result }))
            .catch(error => ({ type: 'stock-movement' as const, result: { error: error.message } }))
        );
      }
      
      if (canViewLowStock && activeTab === 'low-stock') {
        promises.push(
          getLowStockDetailed()
            .then(result => ({ type: 'low-stock' as const, result }))
            .catch(error => ({ type: 'low-stock' as const, result: { error: error.message } }))
        );
      }
      
      if (canViewAgedInventory && activeTab === 'aged-inventory') {
        promises.push(
          getAgedInventory()
            .then(result => ({ type: 'aged-inventory' as const, result }))
            .catch(error => ({ type: 'aged-inventory' as const, result: { error: error.message } }))
        );
      }

      const results = await Promise.all(promises);

      // Reset states
      setPurchaseOrders([]);
      setInventoryByCategory([]);
      setSupplierPerformance([]);
      setStockMovements([]);
      setLowStockItems([]);
      setAgedInventory([]);

      // Process results
      results.forEach(({ type, result }) => {
        if (result && !('error' in result)) {
          switch (type) {
            case 'purchase-orders':
              setPurchaseOrders(Array.isArray(result) ? result : []);
              break;
            case 'inventory-category':
              setInventoryByCategory(Array.isArray(result) ? result : []);
              break;
            case 'supplier-performance':
              setSupplierPerformance(Array.isArray(result) ? result : []);
              break;
            case 'stock-movement':
              setStockMovements(Array.isArray(result) ? result : []);
              break;
            case 'low-stock':
              setLowStockItems(Array.isArray(result) ? result : []);
              break;
            case 'aged-inventory':
              setAgedInventory(Array.isArray(result) ? result : []);
              break;
          }
        } else if (result && 'error' in result) {
          console.warn(`Skipping ${type} due to error:`, result.error);
        }
      });

      // Calculate quick stats
      if (activeTab === 'purchase-orders' && purchaseOrders.length > 0) {
        const totalPurchaseValue = purchaseOrders.reduce((sum, po) => sum + (po.total_value || 0), 0);
        const criticalStockItems = lowStockItems.length;
        
        // Get inventory valuation for total value
        const inventoryResult = await generateLiveReport({
          report_type: 'inventory_valuation',
          warehouse_id: selectedWarehouse !== 'all' ? parseInt(selectedWarehouse) : undefined
        });
        
        const totalInventoryValue = 'error' in inventoryResult ? 0 : inventoryResult.total_value || 0;
        
        setQuickStats({
          totalPurchaseValue,
          activeSuppliers: suppliers.length,
          totalInventoryValue,
          criticalStockItems
        });
      }

    } catch (err) {
      setError('Failed to load report data. Please try again.');
      console.error('Error loading report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Load data when tab changes or filters change
  useEffect(() => {
    if (!isLoadingData) {
      loadReportData();
    }
  }, [activeTab, startDate, endDate, selectedWarehouse, selectedSupplier, isLoadingData]);

  if (isLoadingData) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="mt-2 text-foreground/80">Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Purchase & Inventory Reports</h1>
          <p className="text-muted-foreground mt-2">
            Comprehensive analysis of purchases, inventory, suppliers, and stock movements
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
                />
                <span className="self-center">to</span>
                <Input 
                  type="date" 
                  value={endDate} 
                  onChange={(e) => setEndDate(e.target.value)} 
                />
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
              <label className="text-sm font-medium block mb-2">Supplier</label>
              <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                <SelectTrigger>
                  <SelectValue placeholder="All Suppliers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Suppliers</SelectItem>
                  {suppliers.map((supplier) => (
                    <SelectItem key={supplier.id} value={String(supplier.id)}>
                      {supplier.supplier_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex-1 min-w-[180px]">
              <label className="text-sm font-medium block mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search products, POs, suppliers..." 
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <div>
              <Button onClick={loadReportData} disabled={isLoading} className="min-w-[120px]">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCcw className="mr-2 h-4 w-4" />
                )}
                {isLoading ? 'Loading...' : 'Refresh'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs - Only show tabs user has permission for */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-6 mb-4">
          {canViewPurchaseOrders && (
            <TabsTrigger value="purchase-orders">Purchase Orders</TabsTrigger>
          )}
          {canViewInventoryCategory && (
            <TabsTrigger value="inventory-category">Inventory by Category</TabsTrigger>
          )}
          {canViewSupplierPerformance && (
            <TabsTrigger value="supplier-performance">Supplier Performance</TabsTrigger>
          )}
          {canViewStockMovement && (
            <TabsTrigger value="stock-movement">Stock Movement</TabsTrigger>
          )}
          {canViewLowStock && (
            <TabsTrigger value="low-stock">Low Stock</TabsTrigger>
          )}
          {canViewAgedInventory && (
            <TabsTrigger value="aged-inventory">Aged Inventory</TabsTrigger>
          )}
        </TabsList>

        {/* Tab Content */}
        {canViewPurchaseOrders && (
          <TabsContent value="purchase-orders">
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-2 text-muted-foreground">Loading purchase orders...</p>
              </div>
            ) : error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : purchaseOrders.length === 0 ? (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No purchase orders found for the selected filters.</AlertDescription>
              </Alert>
            ) : (
              <PurchaseOrderList data={purchaseOrders} />
            )}
          </TabsContent>
        )}
        
        {canViewInventoryCategory && (
          <TabsContent value="inventory-category">
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-2 text-muted-foreground">Loading inventory categories...</p>
              </div>
            ) : error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : inventoryByCategory.length === 0 ? (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No inventory categories found.</AlertDescription>
              </Alert>
            ) : (
              <InventoryByCategory data={inventoryByCategory} />
            )}
          </TabsContent>
        )}
        
        {canViewSupplierPerformance && (
          <TabsContent value="supplier-performance">
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-2 text-muted-foreground">Loading supplier performance...</p>
              </div>
            ) : error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : supplierPerformance.length === 0 ? (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No supplier performance data found.</AlertDescription>
              </Alert>
            ) : (
              <SupplierPerformance data={supplierPerformance} />
            )}
          </TabsContent>
        )}
        
        {canViewStockMovement && (
          <TabsContent value="stock-movement">
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-2 text-muted-foreground">Loading stock movements...</p>
              </div>
            ) : error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : stockMovements.length === 0 ? (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No stock movement data found.</AlertDescription>
              </Alert>
            ) : (
              <StockMovementSummary data={stockMovements} />
            )}
          </TabsContent>
        )}
        
        {canViewLowStock && (
          <TabsContent value="low-stock">
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-2 text-muted-foreground">Loading low stock items...</p>
              </div>
            ) : error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : lowStockItems.length === 0 ? (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No low stock items found.</AlertDescription>
              </Alert>
            ) : (
              <LowStockAlerts data={lowStockItems} />
            )}
          </TabsContent>
        )}
        
        {canViewAgedInventory && (
          <TabsContent value="aged-inventory">
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-2 text-muted-foreground">Loading aged inventory...</p>
              </div>
            ) : error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : agedInventory.length === 0 ? (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No aged inventory data found.</AlertDescription>
              </Alert>
            ) : (
              <AgedInventoryReport data={agedInventory} />
            )}
          </TabsContent>
        )}
      </Tabs>

      {/* Quick Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Purchase Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(quickStats.totalPurchaseValue)}</div>
            <p className="text-xs text-muted-foreground">Selected period</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Suppliers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{quickStats.activeSuppliers}</div>
            <p className="text-xs text-muted-foreground">In system</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(quickStats.totalInventoryValue)}</div>
            <p className="text-xs text-muted-foreground">Current valuation</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Critical Stock Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${quickStats.criticalStockItems > 0 ? 'text-red-600' : ''}`}>
              {quickStats.criticalStockItems}
            </div>
            <p className="text-xs text-muted-foreground">Below reorder level</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}