// Projects/features/reports/charts/BudgetUtilizationChart.tsx
"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { useTheme } from "next-themes";
import { formatCurrency } from "@/lib/utils/utils";

interface BudgetUtilizationData {
    name: string;
    totalBudget: number;
    spent: number;
    remaining: number;
    utilizationPercent: number;
}

interface ChartDataItem {
    name: string;
    Spent: number;
    Remaining: number;
    fullName: string;
    utilizationPercent: number;
}

interface BudgetUtilizationChartProps {
    data: BudgetUtilizationData[];
    height?: number;
}

export function BudgetUtilizationChart({ data, height = 400 }: BudgetUtilizationChartProps) {
    const { theme, resolvedTheme } = useTheme();
    const currentTheme = resolvedTheme || theme || "light";
    const isDark = currentTheme === "dark";

    const colors = {
        grid: isDark ? "#334155" : "#e2e8f0",
        text: isDark ? "#f1f5f9" : "#020817",
        tooltipBg: isDark ? "#1e293b" : "#ffffff",
        tooltipText: isDark ? "#f1f5f9" : "#020817",
        spent: isDark ? "#f87171" : "#ef4444",
        remaining: isDark ? "#34d399" : "#10b981",
    };

    const chartData: ChartDataItem[] = data.slice(0, 8).map(item => ({
        name: item.name.length > 20 ? item.name.substring(0, 20) + "..." : item.name,
        Spent: item.spent,
        Remaining: item.remaining,
        fullName: item.name,
        utilizationPercent: item.utilizationPercent,
    }));

    const formatYAxis = (value: number) => {
        if (value >= 1000000) return `৳${(value / 1000000).toFixed(1)}M`;
        if (value >= 1000) return `৳${(value / 1000).toFixed(1)}K`;
        return `৳${value}`;
    };

    if (data.length === 0) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground">
                No budget data available
            </div>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 100, bottom: 10 }}
            >
                <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} strokeOpacity={0.3} horizontal={false} />
                <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: colors.text, opacity: 0.7 }}
                    stroke={colors.grid}
                    tickFormatter={formatYAxis}
                    axisLine={false}
                    tickLine={false}
                />
                <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11, fill: colors.text, opacity: 0.7 }}
                    stroke={colors.grid}
                    axisLine={false}
                    tickLine={false}
                    width={90}
                />
                <Tooltip
                    formatter={(value: number, name: string) => [formatCurrency(value), name === "Spent" ? "Budget Spent" : "Remaining Budget"]}
                    labelFormatter={(label) => {
                        const item = chartData.find(d => d.name === label);
                        return `${item?.fullName || label} - ${item?.utilizationPercent.toFixed(1)}% utilized`;
                    }}
                    contentStyle={{
                        backgroundColor: colors.tooltipBg,
                        border: `1px solid ${colors.grid}`,
                        borderRadius: "6px",
                        color: colors.tooltipText,
                        fontSize: "12px",
                        padding: "8px 12px",
                    }}
                />
                <Bar dataKey="Spent" fill={colors.spent} radius={[0, 4, 4, 0]} name="Spent" />
                <Bar dataKey="Remaining" fill={colors.remaining} radius={[0, 4, 4, 0]} name="Remaining" />
            </BarChart>
        </ResponsiveContainer>
    );
}