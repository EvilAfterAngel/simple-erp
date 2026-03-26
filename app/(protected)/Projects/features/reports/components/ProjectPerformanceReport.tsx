// Projects/features/reports/components/ProjectPerformanceReport.tsx
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, FolderTree, AlertCircle, BarChart3 } from "lucide-react";
import { Project } from "../../../types/project-types";
import { BudgetRequisition } from "../../../types/requisition-types";
import { ProjectEntry } from "../../../types/entry-types";
import { StatsCard } from "../../../core/components/StatsCard";
import { ProjectComparisonChart } from "../charts/ProjectComparisonChart";
import { formatCurrency, formatDate } from "@/lib/utils/utils";

interface DateRange {
    from: Date;
    to: Date;
}

interface ProjectPerformanceReportProps {
    projects: Project[];
    entries: ProjectEntry[];
    requisitions: BudgetRequisition[];
    dateRange: DateRange;
    loading?: boolean;
}

export function ProjectPerformanceReport({
    projects,
    entries,
    requisitions,
    dateRange,
    loading = false,
}: ProjectPerformanceReportProps) {
    // Filter entries and requisitions by date range
    const filteredEntries = useMemo(() => {
        return entries.filter(entry => {
            const entryDate = new Date(entry.created_at);
            return entryDate >= dateRange.from && entryDate <= dateRange.to;
        });
    }, [entries, dateRange]);

    const filteredRequisitions = useMemo(() => {
        return requisitions.filter(req => {
            const reqDate = new Date(req.created_at);
            return reqDate >= dateRange.from && reqDate <= dateRange.to;
        });
    }, [requisitions, dateRange]);

    const performanceData = useMemo(() => {
        return projects
            .map(project => {
                const projectEntries = filteredEntries.filter(e => {
                    const projectId = typeof e.project === "object" ? (e.project as any).id : e.project;
                    return projectId === project.id;
                });
                const projectReqs = filteredRequisitions.filter(r => {
                    const projectName = typeof r.project === "object" ? (r.project as any).name : null;
                    return projectName === project.name;
                });

                const income = projectEntries
                    .filter(e => e.entry_type === "INCOME")
                    .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

                const expenses = projectEntries
                    .filter(e => e.entry_type === "EXPENSE")
                    .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

                const requisitionCount = projectReqs.length;
                const approvedReqs = projectReqs.filter(r => r.status === "APPROVED" || r.status === "DISBURSED").length;
                const approvalRate = requisitionCount > 0 ? (approvedReqs / requisitionCount) * 100 : 0;

                const transactionCount = projectEntries.length;
                const memberCount = project.members?.length || 0;

                // Efficiency = average transaction value
                const avgTransactionValue = transactionCount > 0 ? (income + expenses) / transactionCount : 0;

                return {
                    id: project.id,
                    name: project.name,
                    status: project.status,
                    income,
                    expenses,
                    net: income - expenses,
                    requisitionCount,
                    approvalRate,
                    transactionCount,
                    memberCount,
                    avgTransactionValue,
                    lastUpdated: project.updated_at,
                };
            })
            .filter(p => p.transactionCount > 0 || p.requisitionCount > 0)
            .sort((a, b) => b.net - a.net);
    }, [projects, filteredEntries, filteredRequisitions]);

    const profitableCount = performanceData.filter(p => p.net > 0).length;
    const atRiskCount = performanceData.filter(p => p.net < 0 || (p.expenses > p.income * 1.2)).length;
    const totalProjects = performanceData.length;

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => (
                        <Skeleton key={i} className="h-32" />
                    ))}
                </div>
                <Skeleton className="h-96" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                    title="Active Projects"
                    value={totalProjects.toString()}
                    icon={FolderTree}
                    color="blue"
                />
                <StatsCard
                    title="Profitable"
                    value={profitableCount.toString()}
                    icon={TrendingUp}
                    color="green"
                    trend={totalProjects > 0 ? { value: (profitableCount / totalProjects) * 100, isPositive: true } : undefined}
                />
                <StatsCard
                    title="At Risk"
                    value={atRiskCount.toString()}
                    icon={AlertCircle}
                    color="red"
                />
                <StatsCard
                    title="Avg Transaction"
                    value={formatCurrency(performanceData.reduce((sum, p) => sum + p.avgTransactionValue, 0) / (totalProjects || 1))}
                    icon={BarChart3}
                    color="purple"
                />
            </div>

            {/* Comparison Chart */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Project Performance Comparison</CardTitle>
                    <CardDescription>Net balance comparison across projects</CardDescription>
                </CardHeader>
                <CardContent>
                    {performanceData.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            No project activity in selected date range
                        </div>
                    ) : (
                        <ProjectComparisonChart data={performanceData} height={400} />
                    )}
                </CardContent>
            </Card>

            {/* Performance Table */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Project Performance Metrics</CardTitle>
                    <CardDescription className="text-xs">Key indicators by project</CardDescription>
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
                                    <TableHead className="text-right">Members</TableHead>
                                    <TableHead>Approval Rate</TableHead>
                                    <TableHead>Last Activity</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {performanceData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                                            No project activity in selected date range
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    performanceData.map((project) => (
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
                                            <TableCell className="text-right text-sm">{project.memberCount}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={project.approvalRate > 70 ? "bg-green-100" : "bg-yellow-100"}>
                                                    {project.approvalRate.toFixed(1)}%
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {formatDate(project.lastUpdated)}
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