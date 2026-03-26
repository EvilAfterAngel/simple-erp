// Projects/features/reports/components/BudgetUtilizationReport.tsx
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Wallet, TrendingDown, DollarSign, Percent } from "lucide-react";
import { Project } from "../../../types/project-types";
import { BudgetRequisition } from "../../../types/requisition-types";
import { ProjectEntry } from "../../../types/entry-types";
import { StatsCard } from "../../../core/components/StatsCard";
import { BudgetUtilizationChart } from "../charts/BudgetUtilizationChart"; 

interface DateRange {
    from: Date;
    to: Date;
}

interface BudgetUtilizationReportProps {
    projects: Project[];
    entries: ProjectEntry[];
    requisitions: BudgetRequisition[];
    dateRange: DateRange;
    loading?: boolean;
}

export function BudgetUtilizationReport({
    projects,
    entries,
    requisitions,
    dateRange,
    loading = false,
}: BudgetUtilizationReportProps) {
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

    const projectsWithAccounts = projects.filter(p => p.account);

    const utilizationData = useMemo(() => {
        return projectsWithAccounts
            .map(project => {
                // Filter entries for this project
                const projectEntries = filteredEntries.filter(e => {
                    const projectId = typeof e.project === "object" ? (e.project as any).id : e.project;
                    return projectId === project.id;
                });

                // Filter requisitions for this project
                const projectReqs = filteredRequisitions.filter(r => {
                    const projectName = typeof r.project === "object" ? (r.project as any).name : null;
                    return projectName === project.name;
                });

                const totalBudget = projectReqs
                    .filter(r => r.status === "APPROVED" || r.status === "DISBURSED")
                    .reduce((sum, r) => sum + (typeof r.requested_amount === "string" ? parseFloat(r.requested_amount) : r.requested_amount), 0);

                const spent = projectEntries
                    .filter(e => e.entry_type === "EXPENSE")
                    .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

                const remaining = totalBudget - spent;
                const utilizationPercent = totalBudget > 0 ? (spent / totalBudget) * 100 : 0;

                return {
                    id: project.id,
                    name: project.name,
                    totalBudget,
                    spent,
                    remaining,
                    utilizationPercent,
                    status: project.status,
                    transactionCount: projectEntries.length,
                    requisitionCount: projectReqs.length,
                };
            })
            .filter(p => p.totalBudget > 0 || p.transactionCount > 0)
            .sort((a, b) => b.utilizationPercent - a.utilizationPercent);
    }, [projectsWithAccounts, filteredEntries, filteredRequisitions]);

    const totalBudget = utilizationData.reduce((sum, p) => sum + p.totalBudget, 0);
    const totalSpent = utilizationData.reduce((sum, p) => sum + p.spent, 0);
    const totalRemaining = totalBudget - totalSpent;
    const overallUtilization = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => (
                        <Skeleton key={i} className="h-32" />
                    ))}
                </div>
                <Skeleton className="h-64" />
                <Skeleton className="h-96" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                    title="Total Budget"
                    value={formatCurrency(totalBudget)}
                    icon={Wallet}
                    color="blue"
                />
                <StatsCard
                    title="Total Spent"
                    value={formatCurrency(totalSpent)}
                    icon={TrendingDown}
                    color="red"
                />
                <StatsCard
                    title="Remaining"
                    value={formatCurrency(totalRemaining)}
                    icon={DollarSign}
                    color="green"
                />
                <StatsCard
                    title="Utilization Rate"
                    value={`${overallUtilization.toFixed(1)}%`}
                    icon={Percent}
                    color="purple"
                />
            </div>

            {/* Utilization Chart */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Budget Utilization by Project</CardTitle>
                    <CardDescription>Percentage of budget spent per project</CardDescription>
                </CardHeader>
                <CardContent>
                    {utilizationData.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            No budget utilization data in selected date range
                        </div>
                    ) : (
                        <BudgetUtilizationChart data={utilizationData} height={400} />
                    )}
                </CardContent>
            </Card>

            {/* Detailed Table */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Budget Utilization Details</CardTitle>
                    <CardDescription className="text-xs">
                        Detailed breakdown by project
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Project</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Total Budget</TableHead>
                                    <TableHead className="text-right">Spent</TableHead>
                                    <TableHead className="text-right">Remaining</TableHead>
                                    <TableHead className="text-right">Utilization</TableHead>
                                    <TableHead className="text-right">Requisitions</TableHead>
                                    <TableHead className="text-right">Transactions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {utilizationData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                            No budget utilization data in selected date range
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    utilizationData.map((project) => (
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
                                                                : "bg-red-50 text-red-700 border-red-200"
                                                        }`}
                                                >
                                                    {project.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right font-mono text-sm">
                                                {formatCurrency(project.totalBudget)}
                                            </TableCell>
                                            <TableCell className="text-right font-mono text-sm text-red-600">
                                                {formatCurrency(project.spent)}
                                            </TableCell>
                                            <TableCell className="text-right font-mono text-sm text-green-600">
                                                {formatCurrency(project.remaining)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Badge variant={project.utilizationPercent > 90 ? "destructive" : "default"} className="text-xs">
                                                    {project.utilizationPercent.toFixed(1)}%
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right text-sm">{project.requisitionCount}</TableCell>
                                            <TableCell className="text-right text-sm">{project.transactionCount}</TableCell>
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

// Import missing dependencies
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils/utils";
