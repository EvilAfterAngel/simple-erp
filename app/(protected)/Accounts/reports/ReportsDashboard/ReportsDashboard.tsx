// app/(protected)/Accounts/features/reports/pages/ReportsDashboard.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format } from "date-fns";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, TrendingUp, DollarSign, Factory, Users, Package, Building2, Receipt, BarChart3, AlertCircle } from "lucide-react";

// NEW ICON IMPORTS FOR NAVIGATION CARDS
import { Clock, AlertTriangle, CreditCard } from "lucide-react";

// Chart Components
import { SalesTrendChart } from "../components/charts/SalesTrendChart";
import { CashFlowChart } from "../components/charts/CashFlowChart";
import { ArApChart } from "../components/charts/ArApChart";
import { ProductPerformanceChart } from "../components/charts/ProductPerformanceChart";

// Types
import { SalesTrendDataPoint, CashFlowReport } from "../../types/account-types";

// Actions
import { getCompleteDashboardData } from "../../actions/dashboard-actions";
import { getSalesTrend } from "../../actions/account-actions";


const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

const formatPercentage = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;

interface DashboardData {
    salesSummary: any;
    inventoryValuation: any;
    accountsReceivable: any;
    accountsPayable: any;
    productPerformance: any[];
    cashFlow: CashFlowReport;
    pendingRequisitions: number;
    lowStockItems: number;
    mtdComparison: { currentMTD: number; previousMTD: number; growth: number };
    salesTrend: SalesTrendDataPoint[];
}

export default function ReportsDashboard() {
    const router = useRouter();
    const { can, loading: authLoading } = useAuth();
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const canView = can("view_report");

    useEffect(() => {
        const fetchDashboardData = async () => {
            if (!canView) {
                setLoading(false);
                return;
            }

            setLoading(true);
            try {
                const today = format(new Date(), "yyyy-MM-dd");
                const last7Days = format(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), "yyyy-MM-dd");

                const [dashboardResult, trendResult] = await Promise.all([
                    getCompleteDashboardData(today),
                    getSalesTrend({ start_date: last7Days, end_date: today }),
                ]);

                // Check for errors in dashboardResult
                if (dashboardResult && typeof dashboardResult === "object" && "error" in dashboardResult) {
                    const errorMsg = typeof dashboardResult.error === "string"
                        ? dashboardResult.error
                        : "Failed to load dashboard data";
                    throw new Error(errorMsg);
                }

                // Check for errors in trendResult
                if (trendResult && typeof trendResult === "object" && "error" in trendResult) {
                    const errorMsg = typeof trendResult.error === "string"
                        ? trendResult.error
                        : "Failed to load sales trend data";
                    throw new Error(errorMsg);
                }

                // The dashboardResult already includes salesTrend from getCompleteDashboardData,
                // but we're using the separate trendResult for consistency
                setData({
                    ...dashboardResult,
                    salesTrend: trendResult,
                });
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load dashboard data");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, [canView]);

    if (authLoading || loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!canView) {
        return (
            <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <p className="text-muted-foreground">You don't have permission to view reports.</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-12">
                <p className="text-destructive">{error}</p>
                <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
                    Retry
                </Button>
            </div>
        );
    }

    if (!data) return null;

    const arApData = [
        { name: "Accounts Receivable", value: data.accountsReceivable?.net_accounts_receivable || 0 },
        { name: "Accounts Payable", value: data.accountsPayable?.net_accounts_payable || 0 },
    ];

    const cashFlowData = [
        {
            name: "MTD",
            inflow: data.cashFlow?.total_inflow || 0,
            outflow: data.cashFlow?.total_outflow || 0,
        },
    ];

    const productPerformanceData = (data.productPerformance || []).slice(0, 5).map((item) => ({
        product_name: item.product_name,
        product_sku: item.product_sku,
        units_sold: item.units_sold,
        total_revenue: parseFloat(String(item.total_revenue)),
    }));

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="mb-6">
                <h2 className="text-2xl font-bold">Reports Dashboard</h2>
                <p className="text-muted-foreground text-sm">Comprehensive overview of sales, profitability, and financial metrics</p>
            </div>

            {/* Quick Navigation Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <ReportNavCard
                    title="Sales Reports"
                    description="Sales summary, product performance"
                    icon={<TrendingUp className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/SalesReport")}
                />
                <ReportNavCard
                    title="Financial Reports"
                    description="Cash flow, tax liability, AR/AP"
                    icon={<DollarSign className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/FinancialReport")}
                />
                <ReportNavCard
                    title="Ledger Reports"
                    description="Customer & supplier ledgers"
                    icon={<Users className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/LedgerReport")}
                />
                <ReportNavCard
                    title="Inventory Reports"
                    description="Stock audit, damaged products"
                    icon={<Package className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/InventoryReport")}
                />
                <ReportNavCard
                    title="Branch Performance"
                    description="Branch-wise profitability"
                    icon={<Building2 className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/BranchPerformance")}
                />
                <ReportNavCard
                    title="POS Reconciliation"
                    description="Daily payment reconciliation"
                    icon={<Receipt className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/POSReconciliation")}
                />
                <ReportNavCard
                    title="Tax Reports"
                    description="VAT/GST liability analysis"
                    icon={<Factory className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/TaxReport")}
                />
                <ReportNavCard
                    title="HR Reports"
                    description="Payroll, attendance, commission"
                    icon={<BarChart3 className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/HRReports")}
                />
                {/* NEW NAVIGATION CARDS */}
                <ReportNavCard
                    title="Aged Accounts Receivable"
                    description="Outstanding invoice aging"
                    icon={<Clock className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/AgedAR")}
                />
                <ReportNavCard
                    title="Damaged Products"
                    description="Inventory loss analysis"
                    icon={<AlertTriangle className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/DamagedProducts")}
                />
                <ReportNavCard
                    title="Supplier Payment Analysis"
                    description="Payment cycle analysis"
                    icon={<CreditCard className="h-5 w-5" />}
                    onClick={() => router.push("/Accounts/reports/SupplierPaymentAnalysis")}
                />
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <KpiCard
                    title="Today's Net Sales"
                    value={formatCurrency(data.salesSummary?.net_sales || 0)}
                    trend={data.mtdComparison?.growth}
                />
                <KpiCard
                    title="Gross Profit Today"
                    value={formatCurrency(data.salesSummary?.gross_profit || 0)}
                />
                <KpiCard
                    title="Total Inventory Value"
                    value={formatCurrency(data.inventoryValuation?.total_value || 0)}
                />
                <KpiCard
                    title="Net Accounts Receivable"
                    value={formatCurrency(data.accountsReceivable?.net_accounts_receivable || 0)}
                />
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Sales Trend (Last 7 Days)</CardTitle>
                        <CardDescription>Daily sales performance</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <SalesTrendChart data={data.salesTrend || []} height={250} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">MTD Cash Flow Breakdown</CardTitle>
                        <CardDescription>Inflow vs Outflow</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <CashFlowChart data={cashFlowData} height={250} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Top 5 Product Performance</CardTitle>
                        <CardDescription>Last 30 Days</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ProductPerformanceChart data={productPerformanceData} height={250} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Financial Liquidity Check</CardTitle>
                        <CardDescription>A/R vs A/P</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ArApChart data={arApData} height={250} />
                    </CardContent>
                </Card>
            </div>

            {/* Alerts Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <AlertCard
                    title="Low Stock Items"
                    count={data.lowStockItems || 0}
                    subtext="Nearing reorder point"
                    variant={(data.lowStockItems || 0) > 0 ? "destructive" : "default"}
                />
                <AlertCard
                    title="Pending Requisitions"
                    count={data.pendingRequisitions || 0}
                    subtext="Awaiting approval"
                    variant={(data.pendingRequisitions || 0) > 0 ? "warning" : "default"}
                />
                <AlertCard
                    title="Net Cash Flow"
                    count={Math.round(data.cashFlow?.net_cash_flow || 0)}
                    subtext="Based on daily transactions"
                    variant={(data.cashFlow?.net_cash_flow || 0) >= 0 ? "default" : "destructive"}
                />
            </div>
        </div>
    );
}

// Helper Components
function ReportNavCard({ title, description, icon, onClick }: { title: string; description: string; icon: React.ReactNode; onClick: () => void }) {
    return (
        <Card className="cursor-pointer hover:shadow-md transition-all hover:scale-[1.02]" onClick={onClick}>
            <CardContent className="p-4">
                <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">{icon}</div>
                    <div>
                        <h3 className="font-semibold text-sm">{title}</h3>
                        <p className="text-xs text-muted-foreground">{description}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function KpiCard({ title, value, trend }: { title: string; value: string; trend?: number }) {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                {trend !== undefined && trend !== null && (
                    <p className={`text-xs mt-1 ${trend >= 0 ? "text-green-600" : "text-red-600"}`}>
                        {formatPercentage(trend)} from last month
                    </p>
                )}
            </CardContent>
        </Card>
    );
}

function AlertCard({ title, count, subtext, variant }: { title: string; count: number; subtext: string; variant: "default" | "destructive" | "warning" }) {
    const getStyles = () => {
        switch (variant) {
            case "destructive":
                return "bg-destructive/10 border-destructive/20 text-destructive";
            case "warning":
                return "bg-yellow-100/50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800/30 text-yellow-800 dark:text-yellow-300";
            default:
                return "bg-primary/10 border-primary/20 text-primary";
        }
    };

    return (
        <Card className={`border ${getStyles()}`}>
            <CardContent className="p-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-semibold">{title}</h3>
                        <p className="text-xs opacity-80">{subtext}</p>
                    </div>
                    <div className="text-2xl font-bold">{count.toLocaleString()}</div>
                </div>
            </CardContent>
        </Card>
    );
}