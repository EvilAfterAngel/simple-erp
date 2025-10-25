import { AppSidebar } from "@/components/app-sidebar"
import { Breadcrumb,BreadcrumbItem,BreadcrumbLink,BreadcrumbList,BreadcrumbPage,BreadcrumbSeparator,} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarInset,SidebarProvider,SidebarTrigger,
} from "@/components/ui/sidebar"
import { SalesBarChart } from "./components/charts/sales-bar-chart"
import { QuotationStatusChart } from "./components/charts/quotation-status-chart"
import { fetchMonthlySales, fetchQuotationStatus, fetchCurrentUser } from "./actions/DashboardActions"
import { DashboardData, MonthlySalesData, QuotationStatusData, UserData } from "./types/DashboardTypes"

const defaultDashboardData: DashboardData = {
  summary: {
    total_revenue: 0,
    total_sales_count: 0,
    average_sale_value: 0,
  },
  monthly_breakdown: [],
}

async function getSalesData(): Promise<DashboardData> {
  try {
    const salesData = await fetchMonthlySales()
    
    return {
      summary: {
        total_revenue: parseFloat(salesData.summary.total_revenue as any) || 0,
        total_sales_count: parseInt(salesData.summary.total_sales_count as any) || 0,
        average_sale_value: parseFloat(salesData.summary.average_sale_value as any) || 0,
      },
      monthly_breakdown: salesData.monthly_breakdown.map((item: { month: any; total_sales: any }) => ({
        month: item.month,
        total_sales: parseFloat(item.total_sales as any) || 0,
      }))
    };
  } catch (error) {
    console.error('Failed to fetch sales data:', error)
    return defaultDashboardData
  }
}

function enhanceChartData(originalData: MonthlySalesData[]): { date: string; total_sales: number }[] {
  if (!originalData || originalData.length === 0) return []

  if (originalData.length <= 3) {
    const enhancedData = [...originalData]
    const firstDate = new Date(originalData[0].month)
    const lastDate = new Date(originalData[originalData.length - 1].month)

    for (let i = 1; i <= 2; i++) {
      const prevDate = new Date(firstDate)
      prevDate.setMonth(prevDate.getMonth() - i)
      enhancedData.unshift({ month: prevDate.toISOString().split('T')[0], total_sales: 0 })
    }

    for (let i = 1; i <= 2; i++) {
      const nextDate = new Date(lastDate)
      nextDate.setMonth(nextDate.getMonth() + i)
      enhancedData.push({ month: nextDate.toISOString().split('T')[0], total_sales: 0 })
    }
    
    return enhancedData.map(item => ({
      date: item.month,
      total_sales: Number(item.total_sales) || 0
    }))
  }
  
  return originalData.map(item => ({
    date: item.month,
    total_sales: Number(item.total_sales) || 0
  }))
}

function findBestMonth(data: MonthlySalesData[]): { month: string; sales: number } | null {
  if (!data || data.length === 0) return null;

  return data.reduce(
    (best, current) => {
      return current.total_sales > best.sales ? { month: current.month, sales: current.total_sales } : best;
    },
    { month: data[0].month, sales: data[0].total_sales }
  );
}

async function getQuotationData(): Promise<QuotationStatusData[]> {
  try {
    const quotationData = await fetchQuotationStatus();
    return quotationData.map(item => ({
      ...item,
      total_created: Number(item.total_created) || 0,
      total_successful: Number(item.total_successful) || 0,
      total_unsuccessful: Number(item.total_unsuccessful) || 0,
    }));
  } catch (error) {
    console.error('Failed to fetch quotation data:', error);
    return [];
  }
}

// --- MODIFICATION: Function to fetch current user data ---
async function getCurrentUser(): Promise<UserData | null> {
  try {
    const user = await fetchCurrentUser();
    return user;
  } catch (error) {
    console.error('Failed to fetch user data:', error);
    return null;
  }
}


export default async function Page() {
  // --- MODIFICATION: Fetch user data along with other dashboard data ---
  const [dashboardData, quotationData, currentUser] = await Promise.all([
    getSalesData(),
    getQuotationData(),
    getCurrentUser(),
  ]);

  // --- MODIFICATION: Determine if the user has an admin/manager role ---
  const userRoles = currentUser?.groups?.map(group => group.name) ?? [];
  const isAdminOrManager = userRoles.includes('Admin') || userRoles.includes('Manager');

  const { summary, monthly_breakdown } = dashboardData;
  const chartData = enhanceChartData(monthly_breakdown);
  const bestMonth = findBestMonth(monthly_breakdown);

  // --- MODIFICATION: Extracted QuickNavigation into its own component for clarity and reuse ---
  const QuickNavigation = () => (
    <div className="bg-muted/50 rounded-xl p-4">
      <h3 className="font-semibold text-lg mb-3 text-muted-foreground">Quick Navigation</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <a href="/v2/brand" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Brands</a>
        <a href="/v2/category" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Categories</a>
        <a href="/v2/damageProducts" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Damage Products</a>
        <a href="/v2/grn" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Goods Receipt Notes</a>
        <a href="/v2/Inventory-Adjustment" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Inventory Adjustments</a>
        <a href="/v2/Inventory-Audit" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Inventory Audit</a>
        <a href="/v2/product-catalogs" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Catalogue</a>
        <a href="/v2/productlist" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Management</a>
        <a href="/v2/purchasechallan" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Purchase Challans</a>
        <a href="/v2/purchaseorder" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Purchase Orders</a>
        <a href="/v2/reports" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Inventory Reports</a>
        <a href="/v2/returnorexchange" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Purchase Returns & Exchanges</a>
        <a href="/v2/stock" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Inventory Stock</a>
        <a href="/v2/StockTransfer" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">StockTransfer</a>
        <a href="/v2/supplier" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Supplier</a>
      </div>
    </div>
  );

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">
                    Dashboard
                  </BreadcrumbLink>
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
          {/* --- MODIFICATION: Conditionally render all main dashboard components for Admin/Manager --- */}
          {isAdminOrManager ? (
            <>
              {/* --- Row 1: Summary Cards --- */}
              <div className="grid auto-rows-min gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="bg-muted/50 rounded-xl p-4">
                  <h3 className="font-semibold mb-2 text-muted-foreground">Total Revenue</h3>
                  <p className="text-2xl font-bold">Tk {summary.total_revenue.toFixed(2)}</p>
                </div>            
                <div className="bg-muted/50 rounded-xl p-4">
                  <h3 className="font-semibold mb-2 text-muted-foreground">Total Sales</h3>
                  <p className="text-2xl font-bold">{summary.total_sales_count}</p>
                </div>
                <div className="bg-muted/50 rounded-xl p-4">
                  <h3 className="font-semibold mb-2 text-muted-foreground">Average Sale</h3>
                  <p className="text-2xl font-bold">Tk {summary.average_sale_value.toFixed(2)}</p>
                </div>            
                <div className="bg-muted/50 rounded-xl p-4">
                  <h3 className="font-semibold mb-2 text-muted-foreground">Best Month</h3>
                  {bestMonth ? (
                    <>
                      <p className="text-xl font-bold">Tk {bestMonth.sales.toFixed(2)}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(bestMonth.month).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}
                      </p>
                    </>
                  ) : (
                    <p className="text-xl font-bold">N/A</p>
                  )}
                </div>
              </div>

              {/* --- Row 2: Charts --- */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-muted/50 rounded-xl p-4">
                  <h2 className="font-semibold text-lg mb-2">Monthly Sales</h2>
                  {chartData.length > 0 ? (
                    <SalesBarChart data={chartData} />
                  ) : (
                    <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                      No sales data available
                    </div>
                  )}
                </div>

                <div className="bg-muted/50 rounded-xl p-4">
                  <h2 className="font-semibold text-lg mb-2">Quotation Funnel</h2>
                  {quotationData.length > 0 ? (
                    <QuotationStatusChart data={quotationData} />
                  ) : (
                    <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                      No quotation data available
                    </div>
                  )}
                </div>
              </div>

              {/* --- Row 3: Monthly Breakdown List --- */}
              <div className="bg-muted/50 rounded-xl p-4">
                <h2 className="font-semibold text-lg mb-4">Monthly Sales Breakdown</h2>
                {monthly_breakdown.length > 0 ? (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {monthly_breakdown.map((sale, index) => (
                      <div key={index} className="flex justify-between items-center p-3 bg-background rounded-lg">
                        <span>{new Date(sale.month).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</span>
                        <span className="font-semibold">Tk {sale.total_sales.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-32 text-muted-foreground">
                    No monthly records found
                  </div>
                )}
              </div>
            </>
          ) : null}
          
          {/* --- MODIFICATION: Quick Navigation is always visible to all users --- */}
          <QuickNavigation />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}