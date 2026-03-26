import { Metadata } from 'next';
import { AppSidebar } from "@/components/app-sidebar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
// Assuming these paths are correct for the sales dashboard components
import { SalesBarChart } from "../components/charts/sales-bar-chart";
import { QuotationStatusChart } from "../components/charts/quotation-status-chart";
import { fetchMonthlySales, fetchQuotationStatus, fetchCurrentUser } from "../actions/DashboardActions";
import { DashboardData, MonthlySalesData, QuotationStatusData, UserData } from "../types/DashboardTypes";

const defaultDashboardData: DashboardData = {
  summary: {
    total_revenue: 0,
    total_sales_count: 0,
    average_sale_value: 0,
  },
  monthly_breakdown: [],
};

async function getSalesData(): Promise<DashboardData> {
  try {
    const salesData = await fetchMonthlySales();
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
    console.error('Failed to fetch sales data:', error);
    return defaultDashboardData;
  }
}

function enhanceChartData(originalData: MonthlySalesData[]): { date: string; total_sales: number }[] {
  if (!originalData || originalData.length === 0) return [];

  // This enhancement logic seems specific to displaying a smooth chart even with sparse data.
  // We'll keep it as is, as it's not permission-related.
  if (originalData.length <= 3) {
    const enhancedData = [...originalData];
    // Ensure dates are valid for manipulation
    const firstDate = originalData.length > 0 ? new Date(originalData[0].month) : new Date();
    const lastDate = originalData.length > 0 ? new Date(originalData[originalData.length - 1].month) : new Date();

    for (let i = 1; i <= 2; i++) {
      const prevDate = new Date(firstDate);
      prevDate.setMonth(prevDate.getMonth() - i);
      enhancedData.unshift({ month: prevDate.toISOString().split('T')[0], total_sales: 0 });
    }

    for (let i = 1; i <= 2; i++) {
      const nextDate = new Date(lastDate);
      nextDate.setMonth(nextDate.getMonth() + i);
      enhancedData.push({ month: nextDate.toISOString().split('T')[0], total_sales: 0 });
    }

    return enhancedData.map(item => ({
      date: item.month,
      total_sales: Number(item.total_sales) || 0
    }));
  }

  return originalData.map(item => ({
    date: item.month,
    total_sales: Number(item.total_sales) || 0
  }));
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

async function getCurrentUser(): Promise<UserData | null> {
  try {
    const user = await fetchCurrentUser();
    return user;
  } catch (error) {
    console.error('Failed to fetch user data:', error);
    return null;
  }
}

export const metadata: Metadata = {
  title: 'Sales Dashboard | Analytics & Performance',
  description: 'Comprehensive sales dashboard with revenue analytics, monthly performance tracking, quotation funnel analysis, and business insights',
  keywords: [
    'sales dashboard',
    'revenue analytics',
    'performance metrics',
    'quotation tracking',
    'monthly sales',
    'business intelligence'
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
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://yourdomain.com/dashboard',
    title: 'Sales Dashboard | Analytics & Performance',
    description: 'Comprehensive sales dashboard with revenue analytics and performance tracking',
    siteName: 'Your Sales Platform',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sales Dashboard | Analytics & Performance',
    description: 'Comprehensive sales dashboard with revenue analytics and performance tracking',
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
};

export default async function Page() {
  const [dashboardData, quotationData, currentUser] = await Promise.all([
    getSalesData(),
    getQuotationData(),
    getCurrentUser(),
  ]);

  const userGroups = currentUser?.groups?.map(group => group.name) ?? [];
  const userDepartmentName = currentUser?.department?.department_name;
  const isSuperuser = currentUser?.is_superuser ?? false;
  const userBranch = currentUser?.branch?.name; // ✅ MOVED HERE - Now in correct scope

  // Updated permission flags based on backend
  const isAdmin = isSuperuser || userGroups.includes('Admin');
  // Manager includes Admin as well for dashboard view purposes, meaning Manager sees the comprehensive view
  const isManager = isAdmin || userGroups.includes('Manager');
  // This replaces the old 'isSaleSupport' check. Now it looks for the core 'Sale' department.
  const isSaleDepartmentUser = userDepartmentName === "Sale";

  // Decide if the user should see the restricted "Sale Department" view.
  // This applies if they are in the "Sale" department AND are NOT an Admin or Manager (group role).
  const showRestrictedSaleDepartmentView = isSaleDepartmentUser && !isAdmin && !isManager;

  const { summary, monthly_breakdown } = dashboardData;
  const chartData = enhanceChartData(monthly_breakdown);
  const bestMonth = findBestMonth(monthly_breakdown);

  // QuickNavigation component logic adapted to the new flag
  const QuickNavigation = ({ isRestricted = false }: { isRestricted?: boolean }) => {
    if (isRestricted) {
      return (
        <div className="bg-muted/50 rounded-xl p-4">
          <h3 className="font-semibold text-lg mb-3 text-muted-foreground">Quick Navigation</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            <a href="/Sale/challan" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Challan</a>
            <a href="/Sale/stock" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Stock</a>
          </div>
        </div>
      );
    }

    // Full navigation for everyone else
    return (
      <div className="bg-muted/50 rounded-xl p-4">
        <h3 className="font-semibold text-lg mb-3 text-muted-foreground">Quick Navigation</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          <a href="/Sale/customers" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Customers</a>
          <a href="/Sale/CustomerFollowUp" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Customer Follow Up</a>
          <a href="/Sale/invoice" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Invoice</a>
          <a href="/Sale/invoice-receipts" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Invoice Payment Receipts</a>
          <a href="/Sale/SOCL" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">SOCL</a>
          <a href="/Sale/Exchange" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Sale Exchange</a>
          <a href="/Sale/refund-receipts" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Invoice Refund Receipts</a>
          <a href="/Sale/quotations" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Quotation</a>
          <a href="/Sale/challan" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Challan</a>
          <a href="/Sale/transferdailycash" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Daily Cash Transfer</a>
          <a href="/Sale/branchexpense" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Branch Expense</a>
          <a href="/Sale/dailyreports" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Daily Sale Report</a>
          <a href="/Sale/stock" className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium">Product Stock</a>
        </div>
      </div>
    );
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4 w-full">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <div className="flex items-center justify-between w-full">
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem className="hidden md:block">
                    <BreadcrumbLink href="#">
                      Dashboard
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden md:block" />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Sales Overview</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>

              {/* ✅ FIXED: Branch display now properly positioned */}
              {userBranch && (
                <div className="flex items-center gap-2 ml-4">
                  <span className="text-sm text-muted-foreground">Branch:</span>
                  <span className="text-sm font-semibold bg-primary/10 px-3 py-1 rounded-full">
                    {userBranch}
                  </span>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-4 pt-0 overflow-y-auto">
          {/* Conditional rendering for the main dashboard content */}
          {showRestrictedSaleDepartmentView ? (
            <>
              {/* If restricted, only show Quick Navigation (restricted version) */}
              <QuickNavigation isRestricted={true} />
              {/* You might want to add some basic KPIs or read-only operational info here for restricted users */}
              <div className="grid auto-rows-min gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="bg-muted/50 rounded-xl p-4">
                  <h3 className="font-semibold mb-2 text-muted-foreground">Total Sales Count</h3>
                  <p className="text-2xl font-bold">{summary.total_sales_count}</p>
                </div>
                {/* Perhaps add a direct link to their operational tools here if needed */}
                <div className="bg-muted/50 rounded-xl p-4">
                  <h3 className="font-semibold mb-2 text-muted-foreground">Total Quotations Created</h3>
                  <p className="text-2xl font-bold">{quotationData.reduce((acc, curr) => acc + curr.total_created, 0)}</p>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* --- Row 1: Summary Cards (Full View for Admin/Manager/Others) --- */}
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
              {/* Full Quick Navigation for non-restricted users */}
              <QuickNavigation isRestricted={false} />
            </>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}