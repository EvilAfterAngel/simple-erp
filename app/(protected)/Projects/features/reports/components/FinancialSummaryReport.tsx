// Projects/features/reports/components/FinancialSummaryReport.tsx
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, DollarSign, Wallet } from "lucide-react";
import { ProjectDashboardStats, ProjectMonthlyData } from "../../../types/dashboard-types";
import { Project } from "../../../types/project-types";
import { ProjectEntry } from "../../../types/entry-types";
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import { StatsCard } from "../../../core/components/StatsCard";  // Fixed import
import { IncomeExpenseChart } from "../charts/IncomeExpenseChart";

interface DateRange {
    from: Date;
    to: Date;
}

interface FinancialSummaryReportProps {
    projects: Project[];
    entries: ProjectEntry[];
    stats: ProjectDashboardStats | null;
    dateRange: DateRange;
    loading?: boolean;
}

export function FinancialSummaryReport({
    projects,
    entries,
    stats,
    dateRange,
    loading = false,
}: FinancialSummaryReportProps) {
    // Filter entries by date range
    const filteredEntries = useMemo(() => {
        return entries.filter(entry => {
            const entryDate = new Date(entry.created_at);
            return entryDate >= dateRange.from && entryDate <= dateRange.to;
        });
    }, [entries, dateRange]);

    const totalIncome = useMemo(() => {
        return filteredEntries
            .filter(e => e.entry_type === "INCOME")
            .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);
    }, [filteredEntries]);

    const totalExpenses = useMemo(() => {
        return filteredEntries
            .filter(e => e.entry_type === "EXPENSE")
            .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);
    }, [filteredEntries]);

    const netBalance = totalIncome - totalExpenses;

    // Projects with accounts
    const projectsWithAccounts = projects.filter(p => p.account);

    // Group by project for breakdown
    const projectBreakdown = useMemo(() => {
        return projectsWithAccounts
            .map(project => {
                const projectEntries = filteredEntries.filter(e => {
                    const projectId = typeof e.project === "object" ? (e.project as any).id : e.project;
                    return projectId === project.id;
                });
                const projectIncome = projectEntries
                    .filter(e => e.entry_type === "INCOME")
                    .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);
                const projectExpenses = projectEntries
                    .filter(e => e.entry_type === "EXPENSE")
                    .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

                return {
                    ...project,
                    income: projectIncome,
                    expenses: projectExpenses,
                    net: projectIncome - projectExpenses,
                    transactionCount: projectEntries.length,
                };
            })
            .filter(p => p.transactionCount > 0)
            .sort((a, b) => b.net - a.net);
    }, [projectsWithAccounts, filteredEntries]);

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => (
                        <Skeleton key={i} className="h-32" />
                    ))}
                </div>
                <Skeleton className="h-[350px]" />
                <Skeleton className="h-64" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                    title="Total Income"
                    value={formatCurrency(totalIncome)}
                    icon={TrendingUp}
                    color="green"
                />
                <StatsCard
                    title="Total Expenses"
                    value={formatCurrency(totalExpenses)}
                    icon={TrendingDown}
                    color="red"
                />
                <StatsCard
                    title="Net Balance"
                    value={formatCurrency(netBalance)}
                    icon={DollarSign}
                    color={netBalance >= 0 ? "green" : "red"}
                />
                <StatsCard
                    title="Active Projects"
                    value={stats?.active_projects?.toString() || "0"}
                    icon={Wallet}
                    color="blue"
                />
            </div>

            {/* Chart */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Monthly Financial Trend</CardTitle>
                    <CardDescription>Income vs Expenses over time</CardDescription>
                </CardHeader>
                <CardContent>
                    <IncomeExpenseChart entries={filteredEntries} height={300} />
                </CardContent>
            </Card>

            {/* Project Breakdown Table */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Project Financial Breakdown</CardTitle>
                    <CardDescription className="text-xs">
                        Showing {projectBreakdown.length} projects with activity in this period
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Project</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Income</TableHead>
                                    <TableHead className="text-right">Expenses</TableHead>
                                    <TableHead className="text-right">Net</TableHead>
                                    <TableHead className="text-right">Transactions</TableHead>
                                    <TableHead>Last Activity</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {projectBreakdown.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                            No financial activity in selected date range
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    projectBreakdown.map((project) => (
                                        <TableRow key={project.id}>
                                            <TableCell>
                                                <Link
                                                    href={`/Projects/projects/${project.id}`}
                                                    className="hover:underline font-medium text-sm"
                                                >
                                                    {project.name}
                                                </Link>
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={`text-xs ${project.status === "APPROVED"
                                                            ? "bg-green-50 text-green-700 border-green-200"
                                                            : project.status === "PENDING"
                                                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                                                : project.status === "COMPLETED"
                                                                    ? "bg-blue-50 text-blue-700 border-blue-200"
                                                                    : "bg-red-50 text-red-700 border-red-200"
                                                        }`}
                                                >
                                                    {project.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right font-mono text-sm text-green-600">
                                                {formatCurrency(project.income)}
                                            </TableCell>
                                            <TableCell className="text-right font-mono text-sm text-red-600">
                                                {formatCurrency(project.expenses)}
                                            </TableCell>
                                            <TableCell className={`text-right font-mono text-sm font-medium ${project.net >= 0 ? "text-green-600" : "text-red-600"}`}>
                                                {formatCurrency(project.net)}
                                            </TableCell>
                                            <TableCell className="text-right text-sm">{project.transactionCount}</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {formatDate(project.updated_at)}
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
    );
}