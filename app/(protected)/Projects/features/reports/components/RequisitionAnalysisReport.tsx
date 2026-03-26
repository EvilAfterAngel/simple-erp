// Projects/features/reports/components/RequisitionAnalysisReport.tsx
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { FileText, CheckCircle, Clock, XCircle, CheckCheck } from "lucide-react";
import { BudgetRequisition } from "../../../types/requisition-types";
import { Project } from "../../../types/project-types";
import { formatCurrency, formatDateTime, getUserInitials } from "@/lib/utils/utils";
import { StatsCard } from "../../../core/components/StatsCard";

interface DateRange {
    from: Date;
    to: Date;
}

interface RequisitionAnalysisReportProps {
    requisitions: BudgetRequisition[];
    projects: Project[];
    dateRange: DateRange;
    loading?: boolean;
}

export function RequisitionAnalysisReport({
    requisitions,
    projects,
    dateRange,
    loading = false,
}: RequisitionAnalysisReportProps) {
    // Filter requisitions by date range
    const filteredRequisitions = useMemo(() => {
        return requisitions.filter(req => {
            const reqDate = new Date(req.created_at);
            return reqDate >= dateRange.from && reqDate <= dateRange.to;
        });
    }, [requisitions, dateRange]);

    const totalRequisitions = filteredRequisitions.length;
    const pendingCount = filteredRequisitions.filter(r => r.status === "PENDING").length;
    const approvedCount = filteredRequisitions.filter(r => r.status === "APPROVED").length;
    const rejectedCount = filteredRequisitions.filter(r => r.status === "REJECTED").length;
    const disbursedCount = filteredRequisitions.filter(r => r.status === "DISBURSED").length;

    const totalAmount = filteredRequisitions.reduce((sum, r) => sum + (typeof r.requested_amount === "string" ? parseFloat(r.requested_amount) : r.requested_amount), 0);
    const approvedAmount = filteredRequisitions
        .filter(r => r.status === "APPROVED" || r.status === "DISBURSED")
        .reduce((sum, r) => sum + (typeof r.requested_amount === "string" ? parseFloat(r.requested_amount) : r.requested_amount), 0);

    const approvalRate = totalRequisitions > 0 ? ((approvedCount + disbursedCount) / totalRequisitions) * 100 : 0;

    // Requisitions by project
    const byProject = useMemo(() => {
        return projects
            .map(project => {
                const projectReqs = filteredRequisitions.filter(r => {
                    const projectName = typeof r.project === "object" ? (r.project as any).name : null;
                    return projectName === project.name;
                });
                const projectTotal = projectReqs.reduce((sum, r) => sum + (typeof r.requested_amount === "string" ? parseFloat(r.requested_amount) : r.requested_amount), 0);
                const projectApproved = projectReqs
                    .filter(r => r.status === "APPROVED" || r.status === "DISBURSED")
                    .reduce((sum, r) => sum + (typeof r.requested_amount === "string" ? parseFloat(r.requested_amount) : r.requested_amount), 0);

                return {
                    project: project.name,
                    projectId: project.id,
                    count: projectReqs.length,
                    total: projectTotal,
                    approved: projectApproved,
                    rate: projectTotal > 0 ? (projectApproved / projectTotal) * 100 : 0,
                };
            })
            .filter(p => p.count > 0)
            .sort((a, b) => b.total - a.total);
    }, [projects, filteredRequisitions]);

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => (
                        <Skeleton key={i} className="h-32" />
                    ))}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <Skeleton className="h-64 lg:col-span-1" />
                    <Skeleton className="h-64 lg:col-span-2" />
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
                    title="Total Requisitions"
                    value={totalRequisitions.toString()}
                    icon={FileText}
                    color="blue"
                />
                <StatsCard
                    title="Total Amount"
                    value={formatCurrency(totalAmount)}
                    icon={CheckCircle}
                    color="purple"
                />
                <StatsCard
                    title="Approval Rate"
                    value={`${approvalRate.toFixed(1)}%`}
                    icon={CheckCheck}
                    color="green"
                />
                <StatsCard
                    title="Pending Review"
                    value={pendingCount.toString()}
                    icon={Clock}
                    color="amber"
                />
            </div>

            {/* Status Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle className="text-base">Status Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="flex items-center gap-1">
                                        <div className="w-2 h-2 rounded-full bg-green-500" />
                                        Approved
                                    </span>
                                    <span className="font-medium">{approvedCount}</span>
                                </div>
                                <Progress value={totalRequisitions ? (approvedCount / totalRequisitions) * 100 : 0} className="h-2" />
                            </div>
                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="flex items-center gap-1">
                                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                                        Disbursed
                                    </span>
                                    <span className="font-medium">{disbursedCount}</span>
                                </div>
                                <Progress value={totalRequisitions ? (disbursedCount / totalRequisitions) * 100 : 0} className="h-2" />
                            </div>
                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="flex items-center gap-1">
                                        <div className="w-2 h-2 rounded-full bg-amber-500" />
                                        Pending
                                    </span>
                                    <span className="font-medium">{pendingCount}</span>
                                </div>
                                <Progress value={totalRequisitions ? (pendingCount / totalRequisitions) * 100 : 0} className="h-2" />
                            </div>
                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="flex items-center gap-1">
                                        <div className="w-2 h-2 rounded-full bg-red-500" />
                                        Rejected
                                    </span>
                                    <span className="font-medium">{rejectedCount}</span>
                                </div>
                                <Progress value={totalRequisitions ? (rejectedCount / totalRequisitions) * 100 : 0} className="h-2" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle className="text-base">Requisitions by Project</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Project</TableHead>
                                        <TableHead className="text-right">Count</TableHead>
                                        <TableHead className="text-right">Total Requested</TableHead>
                                        <TableHead className="text-right">Approved</TableHead>
                                        <TableHead className="text-right">Approval Rate</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {byProject.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                                No requisitions in selected date range
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        byProject.map((item) => (
                                            <TableRow key={item.project}>
                                                <TableCell>
                                                    <Link
                                                        href={`/Projects/projects/${item.projectId}`}
                                                        className="hover:underline font-medium text-sm"
                                                    >
                                                        {item.project}
                                                    </Link>
                                                </TableCell>
                                                <TableCell className="text-right">{item.count}</TableCell>
                                                <TableCell className="text-right font-mono text-sm">{formatCurrency(item.total)}</TableCell>
                                                <TableCell className="text-right font-mono text-sm text-green-600">{formatCurrency(item.approved)}</TableCell>
                                                <TableCell className="text-right">
                                                    <Badge variant="outline" className={item.rate > 70 ? "bg-green-100" : "bg-yellow-100"}>
                                                        {item.rate.toFixed(1)}%
                                                    </Badge>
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

            {/* Recent Requisitions */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Requisitions in Period</CardTitle>
                    <CardDescription className="text-xs">All requisitions created in selected date range</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Project</TableHead>
                                    <TableHead>Title</TableHead>
                                    <TableHead>Requested By</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredRequisitions.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                            No requisitions in selected date range
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredRequisitions.map((req) => {
                                        const amount = typeof req.requested_amount === "string" ? parseFloat(req.requested_amount) : req.requested_amount;
                                        const projectName = typeof req.project === "object" ? (req.project as any).name : `Project #${req.project}`;
                                        const requestedBy = req.requested_by?.full_name || req.requested_by?.email || "Unknown";

                                        return (
                                            <TableRow key={req.id}>
                                                <TableCell className="text-sm text-muted-foreground">
                                                    {formatDateTime(req.created_at)}
                                                </TableCell>
                                                <TableCell className="text-sm">{projectName}</TableCell>
                                                <TableCell className="text-sm max-w-[200px] truncate">{req.title}</TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Avatar className="h-6 w-6">
                                                            <AvatarFallback className="text-xs">
                                                                {getUserInitials({ full_name: requestedBy })}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <span className="text-sm">{requestedBy}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right font-mono text-sm">{formatCurrency(amount)}</TableCell>
                                                <TableCell>
                                                    <StatusBadge status={req.status} type="requisition" />
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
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
import { StatusBadge } from "../../../core/components/StatusBadge";