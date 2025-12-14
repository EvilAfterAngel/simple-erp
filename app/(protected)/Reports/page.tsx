import { Metadata } from "next";
import { format } from "date-fns";
import { TrendingUp, Package, CreditCard, AlertTriangle, FileText, Users, Clock, Briefcase } from 'lucide-react';
import { CustomCoinsIcon } from '@/components/icons/CustomCoinsIcon';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { ApiError, SalesTrendDataPoint, ProductPerformanceReportItem, DashboardSummary, MonthlyTaxableIncome, PayrollSummaryReport, ProjectDetailsReport } from "./types/Types";
import { SalesTrendChart } from "./components/charts/SalesTrendChart";
import { ProductPerformanceChart } from "./components/charts/ProductPerformanceChart";
import { KpiCard } from "./components/KpiCard";
import { AlertCard } from "./components/AlertCard";
import { ChartContainer } from "./components/ChartContainer";
import { CashFlowChart } from "./components/charts/CashFlowChart";
import { ArApChart } from "./components/charts/ArApChart";
import { DashboardClientWrapper } from "./dashboard/DashboardClientWrapper";
import { getDashboardSummary, getSalesTrend } from "@/app/(protected)/Reports/actions/actions";
import { formatCurrency } from "@/lib/utils/utils";
import Link from "next/link";


const formatPercentage = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;

interface ReportDashboardData extends DashboardSummary {
  salesTrend: SalesTrendDataPoint[];
}

async function getReportDashboardData(): Promise<ReportDashboardData | ApiError> {
  const today = new Date();
  const targetDate = format(today, "yyyy-MM-dd");
  const last7Days = format(new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000), "yyyy-MM-dd");
  const summaryResult = await getDashboardSummary(targetDate);
  const trendResult = await getSalesTrend({
    start_date: last7Days,
    end_date: targetDate,
  });
  if ('error' in summaryResult) {
    console.error("Dashboard Summary Error:", summaryResult);
    return summaryResult;
  }
  if ('error' in trendResult) {
    console.error("Sales Trend Error:", trendResult);
    return trendResult;
  }
  return {
    ...summaryResult,
    salesTrend: trendResult,
  };
}

export const metadata: Metadata = {
  title: "Reports Dashboard | Business Performance",
  description: "A comprehensive overview of sales, profitability, cash flow, and financial health metrics.",
};
const QuickNavigation = () => (
  <Card>
    <CardHeader>
      <CardTitle>Quick Navigation</CardTitle>
    </CardHeader>
    <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-3">
      <Link
        href="/Reports/aging-analysis"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <Clock className="h-5 w-5 mr-2 text-primary" /> Aging Product Analysis
      </Link>
      <Link
        href="/Reports/branch-performance"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <TrendingUp className="h-5 w-5 mr-2 text-primary" /> Branch Performance
      </Link>
      {/* Fixed: Remove nested Link */}
      <Link
        href="/Reports/cash-flow-tax"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <CustomCoinsIcon className="h-5 w-5 mr-2 text-primary" />
        Financial Analysis Reports
      </Link>
      <Link
        href="/Reports/customer-ledger"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <Users className="h-5 w-5 mr-2 text-primary" /> Customer Ledger
      </Link>
      <Link
        href="/Reports/damaged-products"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <AlertTriangle className="h-5 w-5 mr-2 text-primary" /> Damaged Products
      </Link>
      <Link
        href="/Reports/hr-commission"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <Briefcase className="h-5 w-5 mr-2 text-primary" /> HR Commission
      </Link>
      <Link
        href="/Reports/pos-reconciliation"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <CreditCard className="h-5 w-5 mr-2 text-primary" /> POS Reconciliation
      </Link>
      <Link
        href="/Reports/projects"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <FileText className="h-5 w-5 mr-2 text-primary" /> Projects Reports
      </Link>
      <Link
        href="/Reports/purchase-inventory"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <Package className="h-5 w-5 mr-2 text-primary" /> Purchase Inventory
      </Link>
      <Link
        href="/Reports/sales-summary"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <TrendingUp className="h-5 w-5 mr-2 text-primary" /> Sales & Profit
      </Link>
      <Link
        href="/Reports/supplier-ledger"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <Users className="h-5 w-5 mr-2 text-primary" /> Supplier Ledger
      </Link>
      <Link
        href="/Reports/stock-audit"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        <Package className="h-5 w-5 mr-2 text-primary" /> Stock Audit Trail
      </Link>
    </CardContent>
  </Card>
);

export default async function Page() {
  const dashboardResult = await getReportDashboardData();

  if ('error' in dashboardResult) {
    return (
      <DashboardClientWrapper>
        <div className="p-10 text-center">
          <AlertTriangle className="h-10 w-10 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-bold text-destructive">Failed to Load Dashboard</h2>
          <p className="text-muted-foreground mt-2">Error: {dashboardResult.error}</p>
          {dashboardResult.details && <p className="text-sm text-muted-foreground mt-1">Details: {dashboardResult.details}</p>}
        </div>
      </DashboardClientWrapper>
    );
  }

  const data = dashboardResult;
  const salesTrendData = data.salesTrend.map(item => ({
    date: format(new Date(item.date), 'MMM d'),
    sales: item.sales
  }));
  const cashFlowData = [{
    name: 'MTD',
    inflow: data.cashFlow.total_inflow,
    outflow: data.cashFlow.total_outflow
  }];
  const productPerformanceData: ProductPerformanceReportItem[] = data.productPerformance
    .slice(0, 5)
    .map((item) => ({
      product_name: item.product_name,
      product_sku: item.product_sku,
      units_sold: item.units_sold,
      total_revenue: parseFloat(String(item.total_revenue)),
    }));
  const arApData = [
    { name: 'Accounts Receivable', value: data.accountsReceivable.net_accounts_receivable },
    { name: 'Accounts Payable', value: data.accountsPayable.net_accounts_payable }
  ];
  const kpis = [
    {
      title: "Today's Net Sales",
      value: formatCurrency(data.salesSummary.net_sales),
      comparison: data.mtdComparison.growth,
      icon: CustomCoinsIcon,
      color: 'text-primary'
    },
    {
      title: "Last Net Payroll Paid",
      value: formatCurrency(data.latestPayrollSummary?.total_net_pay || 0),
      comparison: null,
      icon: CustomCoinsIcon,
      color: 'text-orange-600'
    },
    {
      title: "Active Projects",
      value: data.projectDetails?.filter(p => p.status === 'IN_PROGRESS').length || 0,
      comparison: null,
      icon: Briefcase,
      color: 'text-blue-600'
    },
    {
      title: "Avg Monthly Income Tax",
      value: formatCurrency(data.latestEmployeeTax?.monthly_tax || 0),
      comparison: null,
      icon: CreditCard,
      color: 'text-red-600'
    },
    {
      title: "Gross Profit Today",
      value: formatCurrency(data.salesSummary.gross_profit),
      comparison: null,
      icon: TrendingUp,
      color: 'text-green-600'
    },
    {
      title: "MTD Sales Growth",
      value: formatPercentage(data.mtdComparison.growth),
      comparison: null,
      icon: TrendingUp,
      color: data.mtdComparison.growth >= 0 ? 'text-green-600' : 'text-red-600'
    },
    {
      title: "Total Inventory Value",
      value: formatCurrency(data.inventoryValuation.total_value),
      comparison: null,
      icon: Package,
      color: 'text-primary'
    },
    {
      title: "Accounts Receivable",
      value: formatCurrency(data.accountsReceivable.net_accounts_receivable),
      comparison: null,
      icon: CreditCard,
      color: 'text-primary'
    },
    {
      title: "Accounts Payable",
      value: formatCurrency(data.accountsPayable.net_accounts_payable),
      comparison: null,
      icon: CreditCard,
      color: 'text-primary'
    }
  ];

  // --- 3. ALERTS MAPPING ---
  const alerts = [
    {
      icon: AlertTriangle,
      title: "Low Stock Items",
      count: Number(data.lowStockItems) || 0,
      subtext: "Nearing reorder point",
      variant: (Number(data.lowStockItems) || 0) > 0 ? "destructive" : "default"
    },
    {
      icon: FileText,
      title: "Pending Requisitions",
      count: Number(data.pendingRequisitions) || 0,
      subtext: "Awaiting approval",
      variant: (Number(data.pendingRequisitions) || 0) > 0 ? "warning" : "default"
    },
    // ADD NEW ATTENDANCE ALERT
    {
      icon: Users,
      title: "Absent Employees",
      count: data.absentEmployeesToday || 0,
      subtext: "Total absences recorded today",
      variant: (data.absentEmployeesToday || 0) > 0 ? "warning" : "default"
    },
    // END NEW ATTENDANCE ALERT
    {
      icon: Clock,
      title: "Net Cash Flow Today",
      count: Math.round(Number(data.cashFlow.total_inflow) - Number(data.cashFlow.total_outflow)),
      subtext: "Based on daily transactions",
      variant: ((Number(data.cashFlow.total_inflow) - Number(data.cashFlow.total_outflow)) >= 0 ? "default" : "destructive")
    }
  ];

  return (
    <DashboardClientWrapper>
      {/* === HEADER === */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Reports Dashboard</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          A comprehensive overview of sales, profitability, cash flow, and financial health metrics.
        </p>
      </div>

      {/* === ROW 1: OPERATIONAL ALERTS === */}
      <h2 className="text-lg font-semibold text-foreground mb-3">Operational Alerts & Status</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {alerts.map((alert, index) => (
          <AlertCard
            key={index}
            icon={alert.icon}
            title={alert.title}
            count={alert.count}
            subtext={alert.subtext}
            variant={alert.variant as "destructive" | "default" | "warning"}
          />
        ))}
      </div>

      {/* === ROW 2: KEY PERFORMANCE INDICATORS === */}
      <h2 className="text-lg font-semibold text-foreground mb-3">Key Performance Indicators</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 mb-6">
        {kpis.map((kpi, index) => (
          <KpiCard
            key={index}
            title={kpi.title}
            value={kpi.value}
            comparison={kpi.comparison}
            icon={kpi.icon}
            color={kpi.color}
          />
        ))}
      </div>

      {/* === ROW 3: CHARTS SECTION === */}
      <h2 className="text-lg font-semibold text-foreground mb-3">Performance Charts</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <ChartContainer
          title="Sales Trend (Last 7 Days)"
          height="h-[250px]"
        >
          <SalesTrendChart data={salesTrendData} />
        </ChartContainer>

        <ChartContainer
          title="MTD Cash Flow Breakdown"
          height="h-[250px]"
        >
          <CashFlowChart data={cashFlowData} />
        </ChartContainer>

        <ChartContainer
          title="Top 5 Product Performance"
          description="Last 30 Days"
          height="h-[250px]"
        >
          <ProductPerformanceChart data={productPerformanceData} />
        </ChartContainer>

        <ChartContainer
          title="Financial Liquidity Check"
          description="A/R vs A/P"
          height="h-[250px]"
        >
          <ArApChart data={arApData} />
        </ChartContainer>
      </div>

      {/* === ROW 4: ACTIVE PROJECTS === */}
      {data.projectDetails && data.projectDetails.length > 0 && (
        <Card className="mb-6">
          <CardHeader className="py-4">
            <CardTitle className="text-lg">Active Projects</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="divide-y divide-gray-200">
              {data.projectDetails.filter(p => p.status === 'IN_PROGRESS').slice(0, 3).map(project => (
                <li key={project.id} className="py-2">
                  <Link href={`/projects/${project.id}`} className="text-blue-600 hover:underline text-sm">
                    {project.name}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* === ROW 5: QUICK NAVIGATION === */}
      <QuickNavigation />
    </DashboardClientWrapper>
  );
}