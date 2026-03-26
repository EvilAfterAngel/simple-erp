// Projects/core/components/StatsCard.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

export type StatsCardColor = "primary" | "blue" | "green" | "amber" | "red" | "purple";

interface StatsCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    color?: StatsCardColor;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    loading?: boolean;
    className?: string;
}

const colorClasses: Record<StatsCardColor, string> = {
    primary: "bg-primary/10 text-primary",
    blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    green: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
    amber: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    red: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
    purple: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
};

export function StatsCard({
    title,
    value,
    icon: Icon,
    color = "primary",
    trend,
    loading = false,
    className,
}: StatsCardProps) {
    return (
        <Card className={cn("hover:shadow-md transition-shadow", className)}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                <div className={cn("p-2 rounded-full", colorClasses[color])}>
                    <Icon className="h-4 w-4" />
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="h-8 w-24 bg-muted animate-pulse rounded" />
                ) : (
                    <>
                        <div className="text-2xl font-bold">{value}</div>
                        {trend && (
                            <div className="flex items-center gap-1 mt-1">
                                <span
                                    className={cn(
                                        "text-xs font-medium",
                                        trend.isPositive ? "text-green-600" : "text-red-600"
                                    )}
                                >
                                    {trend.isPositive ? "↑" : "↓"} {Math.abs(trend.value)}%
                                </span>
                                <span className="text-xs text-muted-foreground">from last period</span>
                            </div>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}