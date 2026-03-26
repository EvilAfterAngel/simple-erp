// Projects/dashboard/components/ProjectStatsCards.tsx
"use client";

import { FolderTree, CheckCircle, Clock, CheckCheck, Ban, Wallet, TrendingUp, TrendingDown } from "lucide-react";
import { StatsCard, StatsCardColor } from "@/app/(protected)/Projects/core/components/StatsCard";
import { ProjectDashboardStats } from "@/app/(protected)/Projects/types/dashboard-types";
import { formatCurrency } from "@/lib/utils/utils";

interface ProjectStatsCardsProps {
    stats: ProjectDashboardStats;
    loading?: boolean;
}

export function ProjectStatsCards({ stats, loading = false }: ProjectStatsCardsProps) {
    // Type-safe stat cards array
    const statCards: Array<{
        title: string;
        value: number | string;
        icon: any;
        color: StatsCardColor;
    }> = [
            {
                title: "Total Projects",
                value: stats.total_projects,
                icon: FolderTree,
                color: "primary",
            },
            {
                title: "Active Projects",
                value: stats.active_projects,
                icon: CheckCircle,
                color: "green",
            },
            {
                title: "Pending Approval",
                value: stats.pending_approval,
                icon: Clock,
                color: "amber",
            },
            {
                title: "Completed",
                value: stats.completed_projects,
                icon: CheckCheck,
                color: "blue",
            },
            {
                title: "Deleted",
                value: stats.deleted_projects,
                icon: Ban,
                color: "red",
            },
            {
                title: "Total Budget",
                value: formatCurrency(stats.total_budget),
                icon: Wallet,
                color: "purple",
            },
            {
                title: "Net Balance",
                value: formatCurrency(stats.net_balance),
                icon: stats.net_balance >= 0 ? TrendingUp : TrendingDown,
                color: stats.net_balance >= 0 ? "green" : "red",
            },
        ];

    return (
        <>
            {statCards.map((card, index) => (
                <StatsCard
                    key={index}
                    title={card.title}
                    value={card.value}
                    icon={card.icon}
                    color={card.color}
                    loading={loading}
                />
            ))}
        </>
    );
}