// Projects/dashboard/components/RecentActivityCard.tsx
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, FolderTree, FileText, CheckCircle, DollarSign, ArrowUpRight } from "lucide-react";
import { RecentProjectActivity } from "@/app/(protected)/Projects/types/dashboard-types";
import { formatCurrency } from "@/lib/utils/utils";

interface RecentActivityCardProps {
    activities: RecentProjectActivity[];
    loading?: boolean;
}

const getActivityIcon = (type: string) => {
    switch (type) {
        case "PROJECT_CREATED":
            return <FolderTree className="h-4 w-4 text-blue-500" />;
        case "REQUISITION_CREATED":
            return <FileText className="h-4 w-4 text-amber-500" />;
        case "REQUISITION_APPROVED":
            return <CheckCircle className="h-4 w-4 text-green-500" />;
        case "ENTRY_CREATED":
            return <DollarSign className="h-4 w-4 text-purple-500" />;
        case "FUNDS_DISBURSED":
            return <ArrowUpRight className="h-4 w-4 text-indigo-500" />;
        default:
            return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
};

const getActivityColor = (type: string): string => {
    switch (type) {
        case "PROJECT_CREATED":
            return "text-blue-600";
        case "REQUISITION_CREATED":
            return "text-amber-600";
        case "REQUISITION_APPROVED":
            return "text-green-600";
        case "ENTRY_CREATED":
            return "text-purple-600";
        case "FUNDS_DISBURSED":
            return "text-indigo-600";
        default:
            return "text-muted-foreground";
    }
};

export function RecentActivityCard({ activities, loading = false }: RecentActivityCardProps) {
    if (loading) {
        return (
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Clock className="h-5 w-5" />
                        Recent Activity
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <div className="h-16 bg-muted animate-pulse rounded-lg" />
                        <div className="h-16 bg-muted animate-pulse rounded-lg" />
                        <div className="h-16 bg-muted animate-pulse rounded-lg" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Recent Activity
                </CardTitle>
            </CardHeader>
            <CardContent>
                {activities.length > 0 ? (
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                        {activities.map((activity) => (
                            <div
                                key={activity.id}
                                className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors"
                            >
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-background flex items-center justify-center">
                                    {getActivityIcon(activity.activity_type)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <Link
                                            href={`/Projects/projects/${activity.project_id}`}
                                            className="text-sm font-medium hover:underline"
                                        >
                                            {activity.project_name}
                                        </Link>
                                        <span className="text-xs text-muted-foreground">
                                            {new Date(activity.timestamp).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <p className={`text-xs ${getActivityColor(activity.activity_type)}`}>
                                        {activity.description}
                                    </p>
                                    <div className="flex items-center justify-between mt-1">
                                        <span className="text-xs text-muted-foreground">
                                            By: {activity.user}
                                        </span>
                                        {activity.amount && (
                                            <Badge variant="outline" className="text-xs">
                                                {formatCurrency(activity.amount)}
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground">No recent activity</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}