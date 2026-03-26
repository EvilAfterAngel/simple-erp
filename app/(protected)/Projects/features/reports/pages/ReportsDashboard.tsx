// Projects/features/reports/pages/ReportsDashboard.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, subDays, subMonths } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, RefreshCw, AlertCircle } from "lucide-react";

// Icons
import {
    DollarSign,
    FileText,
    TrendingUp,
    TrendingDown,
    Wallet,
    BarChart3,
    PieChart,
    Clock,
    CheckCircle,
    Ban,
    Building,
    Users,
    Package,
    Send,
} from "lucide-react";

// Components
import { ReportNavCard } from "../../../core/components/ReportNavCard";
import { StatsCard } from "../../../core/components/StatsCard";

// Report Components
import { FinancialSummaryReport } from "../components/FinancialSummaryReport";
import { RequisitionAnalysisReport } from "../components/RequisitionAnalysisReport";
import { BudgetUtilizationReport } from "../components/BudgetUtilizationReport";
import { ProjectPerformanceReport } from "../components/ProjectPerformanceReport";
import { ReportFilters } from "../components/ReportFilters";
import { ReportPDF } from "../components/ReportPDF";

// Actions
import { getDashboardStats, getMonthlyData, getPendingRequisitions, getTopProjects } from "../../../actions/dashboard-actions";
import { getRequisitions } from "../../../actions/requisition-actions";
import { getEntries } from "../../../actions/entry-actions";
import { getProjects } from "../../../actions/project-actions";

// Types
import { ProjectDashboardStats, ProjectMonthlyData } from "../../../types/dashboard-types";
import { BudgetRequisition } from "../../../types/requisition-types";
import { ProjectEntry } from "../../../types/entry-types";
import { Project } from "../../../types/project-types";

// Utils
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import { cn } from "@/lib/utils";

interface DateRange {
    from: Date;
    to: Date;
}

export default function ReportsDashboard() {
    const router = useRouter();
    const { can, loading: authLoading } = useAuth();

    // State
    const [activeTab, setActiveTab] = useState<"financial" | "requisition" | "budget" | "performance">("financial");
    const [dateRange, setDateRange] = useState<DateRange>({
        from: subMonths(new Date(), 1),
        to: new Date(),
    });
    const [selectedBranch, setSelectedBranch] = useState<string>("all");
    const [selectedProject, setSelectedProject] = useState<string>("all");

    // Data state
    const [stats, setStats] = useState<ProjectDashboardStats | null>(null);
    const [monthlyData, setMonthlyData] = useState<ProjectMonthlyData[]>([]);
    const [requisitions, setRequisitions] = useState<BudgetRequisition[]>([]);
    const [entries, setEntries] = useState<ProjectEntry[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [generatingPDF, setGeneratingPDF] = useState(false);

    const canView = can("view_report") || can("view");

    // Fetch all report data
    const fetchReportData = useCallback(async () => {
        if (!canView) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const fromDate = format(dateRange.from, "yyyy-MM-dd");
            const toDate = format(dateRange.to, "yyyy-MM-dd");

            const [statsResult, monthlyResult, requisitionsResult, entriesResult, projectsResult] = await Promise.allSettled([
                getDashboardStats(fromDate, toDate),
                getMonthlyData(fromDate, toDate),
                getRequisitions(new URLSearchParams({ page_size: "1000" })),
                getEntries(new URLSearchParams({ page_size: "1000" })),
                getProjects(new URLSearchParams({ page_size: "1000" })),
            ]);

            if (statsResult.status === "fulfilled") setStats(statsResult.value);
            if (monthlyResult.status === "fulfilled") setMonthlyData(monthlyResult.value);
            if (requisitionsResult.status === "fulfilled") setRequisitions(requisitionsResult.value.results);
            if (entriesResult.status === "fulfilled") setEntries(entriesResult.value.results);
            if (projectsResult.status === "fulfilled") setProjects(projectsResult.value.results);
        } catch (err) {
            console.error("Failed to fetch report data:", err);
            setError("Failed to load report data");
            toast.error("Failed to load report data");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [dateRange, canView]);

    useEffect(() => {
        if (!authLoading && canView) {
            fetchReportData();
        }
    }, [fetchReportData, authLoading, canView]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchReportData();
    };

    const handleExportPDF = async () => {
        setGeneratingPDF(true);
        try {
            // PDF generation logic will be implemented with @react-pdf/renderer
            toast.success("PDF export coming soon!");
        } catch (error) {
            toast.error("Failed to generate PDF");
        } finally {
            setGeneratingPDF(false);
        }
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
                                You do not have permission to view reports.
                            </p>
                            <Button asChild variant="outline">
                                <Link href="/Projects/dashboard">
                                    Back to Dashboard
                                </Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // Navigation cards for quick access
    const navigationCards = [
        {
            title: "Financial Summary",
            description: "Income, expenses, and net balance overview",
            icon: DollarSign,
            path: "#financial",
            tab: "financial" as const,
        },
        {
            title: "Requisition Analysis",
            description: "Approval rates and pending requests",
            icon: FileText,
            path: "#requisition",
            tab: "requisition" as const,
        },
        {
            title: "Budget Utilization",
            description: "Budget vs actual spending",
            icon: Wallet,
            path: "#budget",
            tab: "budget" as const,
        },
        {
            title: "Project Performance",
            description: "Key metrics by project",
            icon: BarChart3,
            path: "#performance",
            tab: "performance" as const,
        },
    ];

    return (
        <div className="w-full min-h-screen bg-background">
            {/* Header */}
            <div className="bg-background border-b sticky top-0 z-10">
                <div className="px-3 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h1 className="text-lg md:text-2xl font-bold tracking-tight flex items-center gap-2">
                                <BarChart3 className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                                Project Reports
                            </h1>
                            <p className="text-xs md:text-sm text-muted-foreground">
                                Generate and analyze project performance reports
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            {/* Date Range Picker */}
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

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleExportPDF}
                                disabled={generatingPDF}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm"
                            >
                                {generatingPDF ? (
                                    <Loader2 className="h-3.5 w-3.5 md:mr-2 animate-spin" />
                                ) : (
                                    <span className="hidden md:inline">Export PDF</span>
                                )}
                                <span className="md:hidden">PDF</span>
                            </Button>
                        </div>
                    </div>

                    {/* Quick Navigation Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">
                        {navigationCards.map((card) => (
                            <ReportNavCard
                                key={card.title}
                                title={card.title}
                                description={card.description}
                                icon={card.icon}
                                onClick={() => setActiveTab(card.tab)}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6">
                {/* Filters */}
                <ReportFilters
                    selectedBranch={selectedBranch}
                    onBranchChange={setSelectedBranch}
                    selectedProject={selectedProject}
                    onProjectChange={setSelectedProject}
                    projects={projects}
                    dateRange={dateRange}
                    onDateRangeChange={setDateRange}
                    disabled={loading}
                />

                {/* Loading State */}
                {loading && (
                    <div className="text-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                        <p className="mt-2 text-muted-foreground">Loading report data...</p>
                    </div>
                )}

                {/* Error State */}
                {error && !loading && (
                    <Alert variant="destructive" className="mb-6">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Report Tabs */}
                {!loading && !error && (
                    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="space-y-4">
                        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
                            <TabsTrigger value="financial" className="flex items-center gap-2 text-xs md:text-sm">
                                <DollarSign className="h-4 w-4" />
                                Financial Summary
                            </TabsTrigger>
                            <TabsTrigger value="requisition" className="flex items-center gap-2 text-xs md:text-sm">
                                <FileText className="h-4 w-4" />
                                Requisition Analysis
                            </TabsTrigger>
                            <TabsTrigger value="budget" className="flex items-center gap-2 text-xs md:text-sm">
                                <Wallet className="h-4 w-4" />
                                Budget Utilization
                            </TabsTrigger>
                            <TabsTrigger value="performance" className="flex items-center gap-2 text-xs md:text-sm">
                                <BarChart3 className="h-4 w-4" />
                                Project Performance
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="financial" className="space-y-4">
                            <FinancialSummaryReport
                                projects={projects}
                                entries={entries}
                                stats={stats}
                                dateRange={dateRange}
                                loading={loading}
                            />
                        </TabsContent>

                        <TabsContent value="requisition" className="space-y-4">
                            <RequisitionAnalysisReport
                                requisitions={requisitions}
                                projects={projects}
                                dateRange={dateRange}
                                loading={loading}
                            />
                        </TabsContent>

                        <TabsContent value="budget" className="space-y-4">
                            <BudgetUtilizationReport
                                projects={projects}
                                entries={entries}
                                requisitions={requisitions}
                                dateRange={dateRange}
                                loading={loading}
                            />
                        </TabsContent>

                        <TabsContent value="performance" className="space-y-4">
                            <ProjectPerformanceReport
                                projects={projects}
                                entries={entries}
                                requisitions={requisitions}
                                dateRange={dateRange}
                                loading={loading}
                            />
                        </TabsContent>
                    </Tabs>
                )}
            </div>
        </div>
    );
}

// Import missing dependencies
import Link from "next/link";
import { Loader2 } from "lucide-react";