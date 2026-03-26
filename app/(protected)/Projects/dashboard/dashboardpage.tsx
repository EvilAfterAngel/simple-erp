// app/(protected)/Projects/dashboard/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, subMonths } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, RefreshCw, AlertCircle } from "lucide-react";

// Dashboard Components
import { ProjectStatsCards } from "./components/ProjectStatsCards";
import { PendingRequisitionsCard } from "./components/PendingRequisitionsCard";
import { TopProjectsCard } from "./components/TopProjectsCard";
import { RecentActivityCard } from "./components/RecentActivityCard";
import { QuickStatsCard } from "./components/QuickStatsCard";
import { FundingSourcesCard } from "./components/FundingSourcesCard";
import { MonthlyFinancialChart } from "./charts/MonthlyFinancialChart";
import { FinancialTrendChart } from "./charts/FinancialTrendChart";

// Actions
import { getDashboardStats, getMonthlyData, getRecentActivity, getPendingRequisitions, getTopProjects } from "../actions/dashboard-actions";
import { getAllCentralCashes } from "@/app/(protected)/Accounts/actions/account-actions";

// Types
import { ProjectDashboardStats, ProjectMonthlyData, RecentProjectActivity, BudgetRequisitionSummary, TopProject } from "../types/dashboard-types";
import { CentralCash } from "@/app/(protected)/Accounts/types/account-types";
import { formatCurrency } from "@/lib/utils/utils";
import { Badge } from "@/components/ui/badge";

// Date Range Type
interface DateRange {
    from: Date;
    to: Date;
}

export default function ProjectDashboardPage() {
    const router = useRouter();
    const { can, loading: authLoading } = useAuth();

    // State
    const [stats, setStats] = useState<ProjectDashboardStats | null>(null);
    const [monthlyData, setMonthlyData] = useState<ProjectMonthlyData[]>([]);
    const [recentActivity, setRecentActivity] = useState<RecentProjectActivity[]>([]);
    const [pendingRequisitions, setPendingRequisitions] = useState<BudgetRequisitionSummary[]>([]);
    const [topProjects, setTopProjects] = useState<TopProject[]>([]);
    const [fundingSources, setFundingSources] = useState<CentralCash[]>([]);
    const [dateRange, setDateRange] = useState<DateRange>({
        from: subMonths(new Date(), 1),
        to: new Date(),
    });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<"overview" | "financial">("overview");

    const canView = can("view") || can("see");

    // Calculate total funding available
    const totalFundingAvailable = fundingSources.reduce(
        (sum, source) => sum + (parseFloat(source.balance) || 0),
        0
    );

    // Fetch all dashboard data
    const fetchDashboardData = useCallback(async () => {
        if (!canView) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const [
                statsResult,
                monthlyDataResult,
                activityResult,
                pendingResult,
                topProjectsResult,
                fundingResult,
            ] = await Promise.allSettled([
                getDashboardStats(format(dateRange.from, "yyyy-MM-dd"), format(dateRange.to, "yyyy-MM-dd")),
                getMonthlyData(format(dateRange.from, "yyyy-MM-dd"), format(dateRange.to, "yyyy-MM-dd")),
                getRecentActivity(10),
                getPendingRequisitions(),
                getTopProjects(5),
                getAllCentralCashes(),
            ]);

            if (statsResult.status === "fulfilled") setStats(statsResult.value);
            if (monthlyDataResult.status === "fulfilled") setMonthlyData(monthlyDataResult.value);
            if (activityResult.status === "fulfilled") setRecentActivity(activityResult.value);
            if (pendingResult.status === "fulfilled") setPendingRequisitions(pendingResult.value);
            if (topProjectsResult.status === "fulfilled") setTopProjects(topProjectsResult.value);
            if (fundingResult.status === "fulfilled") setFundingSources(fundingResult.value);

        } catch (err) {
            console.error("Failed to fetch dashboard data:", err);
            setError("Failed to load dashboard data");
            toast.error("Failed to load dashboard data");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [dateRange, canView]);

    useEffect(() => {
        if (!authLoading && canView) {
            fetchDashboardData();
        }
    }, [fetchDashboardData, authLoading, canView]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchDashboardData();
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    if (!canView) {
        return (
            <div className="flex flex-1 items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardContent className="pt-6">
                        <div className="text-center">
                            <div className="p-3 bg-destructive/10 rounded-full w-fit mx-auto mb-4">
                                <AlertCircle className="h-12 w-12 text-destructive" />
                            </div>
                            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
                            <p className="text-muted-foreground mb-4">
                                You do not have permission to access the Project Management Dashboard.
                            </p>
                            <Button asChild variant="outline">
                                <span>Back to Dashboard</span>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-background">
            {/* Header */}
            <div className="bg-background border-b sticky top-0 z-10">
                <div className="px-3 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h1 className="text-lg md:text-2xl font-bold tracking-tight flex items-center gap-2">
                                Project Management Dashboard
                            </h1>
                            <p className="text-xs md:text-sm text-muted-foreground">
                                Overview of all projects, budgets, and activities
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" size="sm" className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm">
                                        <CalendarIcon className="h-3.5 w-3.5 md:mr-2" />
                                        <span className="hidden md:inline">
                                            {format(dateRange.from, "MMM d")} - {format(dateRange.to, "MMM d, yyyy")}
                                        </span>
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="end">
                                    <Calendar
                                        mode="range"
                                        selected={{ from: dateRange.from, to: dateRange.to }}
                                        onSelect={(range) => {
                                            if (range?.from && range?.to) {
                                                setDateRange({ from: range.from, to: range.to });
                                            }
                                        }}
                                        numberOfMonths={2}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleRefresh}
                                disabled={refreshing}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm"
                            >
                                <RefreshCw className={`h-3.5 w-3.5 md:mr-2 ${refreshing ? "animate-spin" : ""}`} />
                                <span className="hidden md:inline">Refresh</span>
                            </Button>
                        </div>
                    </div>

                    {/* Tab Navigation */}
                    <div className="flex flex-wrap gap-2">
                        <TabButton
                            active={activeTab === "overview"}
                            onClick={() => setActiveTab("overview")}
                            icon={<span className="text-xs">📊</span>}
                            label="Overview"
                        />
                        <TabButton
                            active={activeTab === "financial"}
                            onClick={() => setActiveTab("financial")}
                            icon={<span className="text-xs">💰</span>}
                            label="Financial"
                        />
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6">
                {/* Overview Tab */}
                {activeTab === "overview" && (
                    <div className="space-y-4">
                        {/* Stats Cards */}
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
                            <ProjectStatsCards stats={stats || {
                                total_projects: 0,
                                active_projects: 0,
                                pending_approval: 0,
                                completed_projects: 0,
                                deleted_projects: 0,
                                total_budget: 0,
                                total_expenses: 0,
                                total_income: 0,
                                net_balance: 0,
                            }} loading={loading} />
                        </div>

                        {/* Charts Row with Pending Requisitions and Funding Sources */}
                        <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
                            <div className="lg:col-span-4">
                                <MonthlyFinancialChart
                                    data={monthlyData}
                                    title="Monthly Financial Overview"
                                    description="Income vs Expenses by month"
                                />
                            </div>
                            <div className="lg:col-span-3 space-y-4">
                                <PendingRequisitionsCard
                                    requisitions={pendingRequisitions}
                                    loading={loading}
                                />
                                <FundingSourcesCard
                                    sources={fundingSources}
                                    totalAvailable={totalFundingAvailable}
                                    loading={loading}
                                />
                            </div>
                        </div>

                        {/* Bottom Row */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <TopProjectsCard projects={topProjects} loading={loading} />
                            <RecentActivityCard activities={recentActivity} loading={loading} />
                        </div>

                        {/* Quick Stats Card */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <QuickStatsCard stats={stats || {
                                total_projects: 0,
                                active_projects: 0,
                                pending_approval: 0,
                                completed_projects: 0,
                                deleted_projects: 0,
                                total_budget: 0,
                                total_expenses: 0,
                                total_income: 0,
                                net_balance: 0,
                            }} loading={loading} />
                        </div>
                    </div>
                )}

                {/* Financial Tab */}
                {activeTab === "financial" && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <MonthlyFinancialChart
                                data={monthlyData}
                                title="Monthly Financial Overview"
                                description="Income vs Expenses by month"
                            />
                            <FinancialTrendChart
                                data={monthlyData}
                                title="Financial Trends"
                                description="Income, Expenses and Net trend over time"
                            />
                        </div>

                        {/* Financial Summary Card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Financial Summary</CardTitle>
                                <CardDescription>Detailed breakdown of project finances</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="p-4 bg-muted/30 rounded-lg">
                                        <div className="text-sm text-muted-foreground">Total Income</div>
                                        <div className="text-2xl font-bold text-green-600">
                                            +{formatCurrency(stats?.total_income || 0)}
                                        </div>
                                    </div>
                                    <div className="p-4 bg-muted/30 rounded-lg">
                                        <div className="text-sm text-muted-foreground">Total Expenses</div>
                                        <div className="text-2xl font-bold text-red-600">
                                            -{formatCurrency(stats?.total_expenses || 0)}
                                        </div>
                                    </div>
                                    <div className="p-4 bg-muted/30 rounded-lg">
                                        <div className="text-sm text-muted-foreground">Net Balance</div>
                                        <div className={`text-2xl font-bold ${(stats?.net_balance || 0) >= 0 ? "text-green-600" : "text-red-600"}`}>
                                            {formatCurrency(stats?.net_balance || 0)}
                                        </div>
                                    </div>
                                    <div className="p-4 bg-muted/30 rounded-lg">
                                        <div className="text-sm text-muted-foreground">Available Funding</div>
                                        <div className="text-2xl font-bold text-indigo-600">
                                            {formatCurrency(totalFundingAvailable)}
                                        </div>
                                    </div>
                                </div>

                                {/* Funding Sources Breakdown */}
                                {fundingSources.length > 0 && (
                                    <div className="mt-6">
                                        <h3 className="text-sm font-medium mb-3">Funding Sources Breakdown</h3>
                                        <div className="space-y-2">
                                            {fundingSources.map((source) => (
                                                <div key={source.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                                                    <div>
                                                        <p className="font-medium text-sm">{source.name}</p>
                                                        <p className="text-xs text-muted-foreground">{source.location || "Main"}</p>
                                                    </div>
                                                    <Badge variant="secondary" className="font-mono">
                                                        {formatCurrency(parseFloat(source.balance) || 0)}
                                                    </Badge>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </div>
    );
}

// Tab Button Component
function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
    return (
        <Button
            variant={active ? "default" : "ghost"}
            size="sm"
            onClick={onClick}
            className={`rounded-full h-8 px-3 text-xs ${active ? "bg-primary text-primary-foreground" : ""}`}
        >
            {icon}
            <span className="ml-1.5 hidden sm:inline">{label}</span>
        </Button>
    );
}