// app/(protected)/Inventory/dashboard/page.tsx

import { Metadata } from 'next'
import { AppSidebar } from "@/components/app-sidebar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import Link from 'next/link';
import { fetchCurrentUser, fetchInventoryDashboardData } from "../actions/DashboardActions";
import { InventoryDashboardData } from "../types/InventoryDashboardTypes";
import { StockValuePieChart } from "../components/charts/stock-value-pie-chart";
import { HorizontalBarChart } from "../components/charts/horizontal-bar-chart";

const KpiCard = ({ title, value, href, colorClass = "" }: { title: string, value: string | number, href?: string, colorClass?: string }) => {
  const content = (
    <div className="bg-card rounded-lg border border-border p-4 transition-all hover:shadow-md">
      <h3 className="font-semibold mb-2 text-muted-foreground text-sm">{title}</h3>
      <p className={`text-2xl font-bold ${colorClass}`}>{value}</p>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
};

const OperationsQueue = ({ data }: { data: InventoryDashboardData['operational_status'] }) => (
  <div className="bg-card rounded-lg border border-border p-4">
    <h2 className="font-semibold text-lg mb-4">Operations Queue</h2>
    <div className="space-y-2">
      <Link href="/Inventory/purchaseorder?status=draft" className="flex justify-between items-center p-3 bg-background rounded-lg border border-border hover:bg-accent transition-colors">
        <span>Draft POs to Review</span>
        <span className="font-semibold bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">{data.draft_pos_to_review_count}</span>
      </Link>
      <Link href="/Inventory/grn?status=pending" className="flex justify-between items-center p-3 bg-background rounded-lg hover:bg-accent">
        <span>GRNs Pending Review</span>
        <span className="font-semibold bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">{data.grns_pending_review_count}</span>
      </Link>
      <Link href="/Inventory/grn?status=reviewed" className="flex justify-between items-center p-3 bg-background rounded-lg hover:bg-accent">
        <span>GRNs Pending Approval</span>
        <span className="font-semibold bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">{data.grns_pending_approval_count}</span>
      </Link>
      <Link href="/Inventory/returnorexchange?status=pending_claim" className="flex justify-between items-center p-3 bg-background rounded-lg hover:bg-accent">
        <span>Pending Supplier Returns</span>
        <span className="font-semibold bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">{data.pending_return_claims_count}</span>
      </Link>
    </div>
  </div>
);

// Updated QuickNavigation with role-based visibility
const QuickNavigation = ({ userRole }: { userRole: 'administrator' | 'manager' | 'user' }) => {
  // Administrator sees everything
  if (userRole === 'administrator') {
    return (
      <div className="bg-muted/50 rounded-xl p-4">
        <h3 className="font-semibold text-lg mb-3 text-muted-foreground">Quick Navigation</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          <Link href="/Inventory/supplier" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Supplier</Link>
          <Link href="/Inventory/brand" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Brands</Link>
          <Link href="/Inventory/category" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Categories</Link>
          <Link href="/Inventory/productlist" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Management</Link>
          <Link href="/Inventory/product-catalogs" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Catalogs</Link>
          <Link href="/Inventory/stock" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Inventory Stock</Link>
          <Link href="/Inventory/purchaseorder" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Purchase Orders</Link>
          <Link href="/Inventory/grn" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Goods Receipt Notes</Link>
          <Link href="/Inventory/returnorexchange" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Purchase Returns</Link>
          <Link href="/Inventory/StockTransfer" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Stock Transfer</Link>
          <Link href="/Inventory/damageProducts" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Damage Products</Link>
          <Link href="/Inventory/Inventory-Adjustment" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Adjustments</Link>
          <Link href="/Inventory/Inventory-Audit" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Inventory Audit</Link>
          <Link href="/Inventory/purchasechallan" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Purchase Challans</Link>
        </div>
      </div>
    );
  }

  // Manager sees core operational links
  if (userRole === 'manager') {
    return (
      <div className="bg-muted/50 rounded-xl p-4">
        <h3 className="font-semibold text-lg mb-3 text-muted-foreground">Quick Navigation</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          <Link href="/Inventory/productlist" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Management</Link>
          <Link href="/Inventory/product-catalogs" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Catalogs</Link>
          <Link href="/Inventory/stock" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Inventory Stock</Link>
          <Link href="/Inventory/purchaseorder" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Purchase Orders</Link>
          <Link href="/Inventory/grn" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Goods Receipt Notes</Link>
          <Link href="/Inventory/returnorexchange" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Purchase Returns</Link>
          <Link href="/Inventory/StockTransfer" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Stock Transfer</Link>
          <Link href="/Inventory/damageProducts" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Damage Products</Link>
        </div>
      </div>
    );
  }

  // Regular user sees basic operational links
  return (
    <div className="bg-muted/50 rounded-xl p-4">
      <h3 className="font-semibold text-lg mb-3 text-muted-foreground">Quick Navigation</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <Link href="/Inventory/productlist" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Management</Link>
        <Link href="/Inventory/product-catalogs" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Catalogs</Link>
        <Link href="/Inventory/stock" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Inventory Stock</Link>
        <Link href="/Inventory/purchaseorder" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Purchase Orders</Link>
      </div>
    </div>
  );
};

export const metadata: Metadata = {
  title: 'Inventory Dashboard | Stock Management & Analytics',
  description: 'Comprehensive inventory management dashboard with stock tracking, warehouse analytics, purchase order management, and inventory performance insights',
  keywords: [
    'inventory dashboard',
    'stock management',
    'warehouse analytics',
    'purchase orders',
    'inventory tracking',
    'stock value',
    'inventory analytics',
    'supplier management'
  ].join(', '),
  authors: [{ name: 'Your Company' }],
  creator: 'Your Company',
  publisher: 'Your Company',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://yourdomain.com'),
  alternates: {
    canonical: '/Inventory/dashboard',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://yourdomain.com/Inventory/dashboard',
    title: 'Inventory Dashboard | Stock Management & Analytics',
    description: 'Real-time inventory tracking, stock analytics, and warehouse management insights',
    siteName: 'Your Inventory Management System',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Inventory Dashboard | Stock Management & Analytics',
    description: 'Real-time inventory tracking and warehouse management insights',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default async function InventoryDashboardPage() {
  const [dashboardData, currentUser] = await Promise.all([
    fetchInventoryDashboardData(),
    fetchCurrentUser()
  ]);

  const { kpis, operational_status, insights } = dashboardData;

  // Get user groups - matching backend: 'User', 'Manager', 'Administrator'
  const userGroups = currentUser?.groups?.map(group => group.name) ?? [];

  // Determine user role based on backend groups
  const isSuperuser = currentUser?.is_superuser ?? false;

  // Role hierarchy: Administrator > Manager > User
  const isAdministrator = isSuperuser || userGroups.includes('Administrator');
  const isManager = isAdministrator || userGroups.includes('Manager');
  const isUser = isManager || userGroups.includes('User');

  // Determine user role string for component display
  const userRole: 'administrator' | 'manager' | 'user' = isAdministrator ? 'administrator' : isManager ? 'manager' : 'user';

  // Department check for additional context (but not for permission restriction)
  const userDepartmentName = currentUser?.department?.department_name;
  const isInventoryDepartment = userDepartmentName === 'Inventory';

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">Dashboard</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Inventory Overview</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-4 pt-0 overflow-y-auto">

          {/* KPIs Section - Role-based visibility */}
          <div className="grid auto-rows-min gap-4 md:grid-cols-2 lg:grid-cols-5">

            {/* Administrator-only KPIs (financial data) */}
            {isAdministrator && (
              <>
                <KpiCard
                  title="Total Inventory Value"
                  value={`Tk ${kpis.total_inventory_value.toFixed(2)}`}
                />
                <KpiCard
                  title="Value of Open POs"
                  value={`Tk ${kpis.open_po_value.toFixed(2)}`}
                />
              </>
            )}

            {/* Manager+ KPIs */}
            {isManager && (
              <KpiCard
                title="Total Unique Products"
                value={kpis.total_skus}
              />
            )}

            {/* Available to all authenticated users */}
            <KpiCard
              title="Items with Low Stock"
              value={kpis.low_stock_items_count}
              href="/Inventory/stock?status=low_stock"
            />
            <KpiCard
              title="Items Out of Stock"
              value={kpis.out_of_stock_items_count}
              href="/Inventory/stock?status=out_of_stock"
            />
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

            {/* Stock Value by Warehouse - Administrator only */}
            {isAdministrator && (
              <div className="lg:col-span-2 bg-muted/50 rounded-xl p-4">
                <h2 className="font-semibold text-lg mb-2">Stock Value by Warehouse</h2>
                {insights.stock_value_by_warehouse.length > 0 ? (
                  <StockValuePieChart data={insights.stock_value_by_warehouse} />
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                    No stock value data available
                  </div>
                )}
              </div>
            )}

            {/* Operations Queue - Available to all authenticated users */}
            <div className={!isAdministrator ? "lg:col-span-3" : ""}>
              <OperationsQueue data={operational_status} />
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

            {/* Best Selling - Available to all authenticated users */}
            <div className="bg-muted/50 rounded-xl p-4">
              <h2 className="font-semibold text-lg mb-2">Top 5 Best-Selling Products</h2>
              {insights.best_selling_products.length > 0 ? (
                <HorizontalBarChart
                  data={insights.best_selling_products}
                  nameKey="product__product_name"
                  dataKey="total_sold"
                />
              ) : (
                <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                  No sales data
                </div>
              )}
            </div>

            {/* Damaged Products - Available to all authenticated users */}
            <div className="bg-muted/50 rounded-xl p-4">
              <h2 className="font-semibold text-lg mb-2">Top 5 Damaged Products</h2>
              {insights.top_damaged_products.length > 0 ? (
                <HorizontalBarChart
                  data={insights.top_damaged_products}
                  nameKey="product__product_name"
                  dataKey="total_damaged"
                />
              ) : (
                <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                  No damaged product data
                </div>
              )}
            </div>

            {/* Top Suppliers - Administrator only */}
            {isAdministrator && (
              <div className="bg-muted/50 rounded-xl p-4">
                <h2 className="font-semibold text-lg mb-2">Top 5 Suppliers by Value</h2>
                {insights.top_suppliers.length > 0 ? (
                  <HorizontalBarChart
                    data={insights.top_suppliers}
                    nameKey="supplier_name"
                    dataKey="purchase_value"
                  />
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                    No purchase data
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Navigation - Role-based */}
          <div className="grid grid-cols-1 gap-4">
            <QuickNavigation userRole={userRole} />
          </div>

        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}