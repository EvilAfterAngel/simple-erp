// Projects/dashboard/components/QuickStatsCard.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, TrendingDown } from "lucide-react";
import { ProjectDashboardStats } from "@/app/(protected)/Projects/types/dashboard-types";
import { formatCurrency } from "@/lib/utils/utils";

interface QuickStatsCardProps {
    stats: ProjectDashboardStats;
    loading?: boolean;
}

export function QuickStatsCard({ stats, loading = false }: QuickStatsCardProps) {
    if (loading) {
        return (
            <Card className="bg-gradient-to-br from-primary/5 to-primary/10">
                <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Quick Overview</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <div className="h-8 bg-muted animate-pulse rounded" />
                        <div className="h-8 bg-muted animate-pulse rounded" />
                        <div className="h-8 bg-muted animate-pulse rounded" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10">
            <CardHeader className="pb-2">
                <CardTitle className="text-lg">Quick Overview</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Wallet className="h-4 w-4 text-green-500" />
                            <span className="text-sm">Total Income</span>
                        </div>
                        <span className="font-mono text-sm font-medium text-green-600">
                            +{formatCurrency(stats.total_income)}
                        </span>
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Wallet className="h-4 w-4 text-red-500" />
                            <span className="text-sm">Total Expenses</span>
                        </div>
                        <span className="font-mono text-sm font-medium text-red-600">
                            -{formatCurrency(stats.total_expenses)}
                        </span>
                    </div>

                    <div className="border-t pt-2 mt-2">
                        <div className="flex items-center justify-between font-medium">
                            <span>Net Balance</span>
                            <span className={`font-mono ${stats.net_balance >= 0 ? "text-green-600" : "text-red-600"}`}>
                                {formatCurrency(stats.net_balance)}
                            </span>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}