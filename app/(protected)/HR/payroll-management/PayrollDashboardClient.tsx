// app/(protected)/HR/payroll-management/PayrollDashboardClient.tsx
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import {
    Wallet,
    TrendingUp,
    TrendingDown,
    Users,
    Calendar,
    FileText,
    RefreshCw,
    Plus,
    Eye,
    CheckCircle,
    Clock,
    AlertCircle,
    DollarSign,
    Landmark,
    Receipt,
    FileCheck,
    BarChart3,
    Settings,
    ListChecks,
    Calculator,
    Building,
} from "lucide-react";

// Core Components
import { StatsCard } from "@/app/(protected)/HR/payroll-management/core/components/StatsCard";
import { StatusBadge } from "@/app/(protected)/HR/payroll-management/core/components/StatusBadge";

// Import feature pages
import AllowancesPage from "./features/allowances/pages/AllowancesPage";
import DeductionsPage from "./features/deductions/pages/DeductionsPage";
import SalaryStructuresPage from "./features/salary-structures/pages/SalaryStructuresPage";
import PayslipsPage from "./features/payslips/pages/PayslipsPage";
import PayrollPeriodsPage from "./features/payroll-periods/pages/PayrollPeriodsPage";
import TaxReportsPage from "./features/tax-reports/pages/TaxReportsPage";
import BulkOperationsPage from "./features/bulk-operations/pages/BulkOperationsPage";

// Types
interface DashboardStats {
    totalEmployees: number;
    pendingPayslips: number;
    paidThisMonth: number;
    totalNetPay: number;
    totalOvertimeHours: number;
    totalShortageHours: number;
    currentPeriod: string | null;
}

// Mock data for dashboard (replace with actual API calls)
const mockStats: DashboardStats = {
    totalEmployees: 0,
    pendingPayslips: 0,
    paidThisMonth: 0,
    totalNetPay: 0,
    totalOvertimeHours: 0,
    totalShortageHours: 0,
    currentPeriod: null,
};

export default function PayrollDashboardClient() {
    const router = useRouter();
    const { can, user, loading: authLoading } = useAuth();
    const [activeTab, setActiveTab] = useState("overview");
    const [stats, setStats] = useState<DashboardStats>(mockStats);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const canView = can("view") || can("see");
    const canManage = can("add") || can("create") || can("change") || can("edit");

    // Fetch dashboard stats
    const fetchStats = async () => {
        setLoading(true);
        try {
            // TODO: Replace with actual API call
            // const response = await apiFetch("payroll/payslips/summary/");
            // const data = await response.json();
            // setStats(data);

            // Use mock data for now
            setStats(mockStats);
        } catch (error) {
            console.error("Failed to fetch dashboard stats:", error);
            toast.error("Failed to load dashboard statistics");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (!authLoading && canView) {
            fetchStats();
        }
    }, [authLoading, canView]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchStats();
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
                                You do not have permission to access the Payroll Management module.
                            </p>
                            <Button asChild variant="outline">
                                <Link href="/dashboard">Back to Dashboard</Link>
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
                                <Wallet className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                                Payroll Management
                            </h1>
                            <p className="text-xs md:text-sm text-muted-foreground">
                                Manage employee salaries, allowances, deductions, and payroll processing
                            </p>
                        </div>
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

                    {/* Quick Navigation Buttons */}
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("overview")}
                            className={`rounded-full h-8 px-3 text-xs ${activeTab === "overview" ? "bg-primary/10" : ""}`}
                        >
                            Overview
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("allowances")}
                            className={`rounded-full h-8 px-3 text-xs ${activeTab === "allowances" ? "bg-primary/10" : ""}`}
                        >
                            Allowances
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("deductions")}
                            className={`rounded-full h-8 px-3 text-xs ${activeTab === "deductions" ? "bg-primary/10" : ""}`}
                        >
                            Deductions
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("structures")}
                            className={`rounded-full h-8 px-3 text-xs ${activeTab === "structures" ? "bg-primary/10" : ""}`}
                        >
                            Salary Structures
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("payslips")}
                            className={`rounded-full h-8 px-3 text-xs ${activeTab === "payslips" ? "bg-primary/10" : ""}`}
                        >
                            Payslips
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("periods")}
                            className={`rounded-full h-8 px-3 text-xs ${activeTab === "periods" ? "bg-primary/10" : ""}`}
                        >
                            Payroll Periods
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("tax-reports")}
                            className={`rounded-full h-8 px-3 text-xs ${activeTab === "tax-reports" ? "bg-primary/10" : ""}`}
                        >
                            Tax Reports
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("bulk")}
                            className={`rounded-full h-8 px-3 text-xs ${activeTab === "bulk" ? "bg-primary/10" : ""}`}
                        >
                            Bulk Operations
                        </Button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6">
                {activeTab === "overview" && (
                    <div className="space-y-4">
                        {/* Stats Cards */}
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            <StatsCard
                                title="Total Employees"
                                value={loading ? "..." : stats.totalEmployees}
                                icon={Users}
                                color="blue"
                            />
                            <StatsCard
                                title="Pending Payslips"
                                value={loading ? "..." : stats.pendingPayslips}
                                icon={Clock}
                                color="amber"
                            />
                            <StatsCard
                                title="Paid This Month"
                                value={loading ? "..." : stats.paidThisMonth}
                                icon={CheckCircle}
                                color="green"
                            />
                            <StatsCard
                                title="Total Net Pay"
                                value={loading ? "..." : `৳${stats.totalNetPay.toLocaleString()}`}
                                icon={DollarSign}
                                color="purple"
                            />
                            <StatsCard
                                title="Overtime Hours"
                                value={loading ? "..." : stats.totalOvertimeHours.toFixed(1)}
                                icon={TrendingUp}
                                color="indigo"
                            />
                            <StatsCard
                                title="Shortage Hours"
                                value={loading ? "..." : stats.totalShortageHours.toFixed(1)}
                                icon={TrendingDown}
                                color="red"
                            />
                        </div>

                        {/* Quick Actions */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <ListChecks className="h-4 w-4 text-primary" />
                                        Quick Actions
                                    </CardTitle>
                                    <CardDescription className="text-xs">
                                        Common payroll operations
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-2 gap-2">
                                        {canManage && (
                                            <>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="justify-start h-9 text-xs"
                                                    onClick={() => setActiveTab("payslips")}
                                                >
                                                    <Plus className="mr-2 h-3 w-3" />
                                                    Generate Payslip
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="justify-start h-9 text-xs"
                                                    onClick={() => setActiveTab("structures")}
                                                >
                                                    <Calculator className="mr-2 h-3 w-3" />
                                                    Create Salary Structure
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="justify-start h-9 text-xs"
                                                    onClick={() => setActiveTab("bulk")}
                                                >
                                                    <RefreshCw className="mr-2 h-3 w-3" />
                                                    Bulk Payroll
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="justify-start h-9 text-xs"
                                                    onClick={() => setActiveTab("tax-reports")}
                                                >
                                                    <BarChart3 className="mr-2 h-3 w-3" />
                                                    Generate Tax Report
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <Calendar className="h-4 w-4 text-primary" />
                                        Current Payroll Period
                                    </CardTitle>
                                    <CardDescription className="text-xs">
                                        Active payroll period information
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {loading ? (
                                        <Skeleton className="h-12 w-full" />
                                    ) : stats.currentPeriod ? (
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-medium">{stats.currentPeriod}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {stats.pendingPayslips} pending payslips
                                                </p>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 text-xs"
                                                onClick={() => setActiveTab("periods")}
                                            >
                                                Manage Periods
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="text-center py-4">
                                            <p className="text-sm text-muted-foreground">No active payroll period</p>
                                            <Button
                                                variant="link"
                                                size="sm"
                                                className="text-xs mt-1"
                                                onClick={() => setActiveTab("periods")}
                                            >
                                                Create Period
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        {/* Recent Activity */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Eye className="h-4 w-4 text-primary" />
                                    Recent Activity
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Latest payroll operations and updates
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="text-center py-8 text-muted-foreground">
                                    <p className="text-sm">No recent activity to display</p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {activeTab === "allowances" && <AllowancesPage />}
                {activeTab === "deductions" && <DeductionsPage />}
                {activeTab === "structures" && <SalaryStructuresPage />}
                {activeTab === "payslips" && <PayslipsPage />}
                {activeTab === "periods" && <PayrollPeriodsPage />}
                {activeTab === "tax-reports" && <TaxReportsPage />}
                {activeTab === "bulk" && <BulkOperationsPage />}
            </div>
        </div>
    );
}