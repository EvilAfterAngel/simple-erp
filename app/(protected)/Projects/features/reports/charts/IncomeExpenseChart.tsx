// Projects/features/reports/charts/IncomeExpenseChart.tsx
"use client";

import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useTheme } from "next-themes";
import { format, startOfMonth, endOfMonth, eachMonthOfInterval } from "date-fns";
import { ProjectEntry } from "../../../types/entry-types";
import { formatCurrency } from "@/lib/utils/utils";

interface IncomeExpenseChartProps {
    entries: ProjectEntry[];
    height?: number;
}

export function IncomeExpenseChart({ entries, height = 300 }: IncomeExpenseChartProps) {
    const { theme, resolvedTheme } = useTheme();
    const currentTheme = resolvedTheme || theme || "light";
    const isDark = currentTheme === "dark";

    const chartData = useMemo(() => {
        if (entries.length === 0) return [];

        const dates = entries.map(e => new Date(e.created_at));
        const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
        const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));

        const months = eachMonthOfInterval({ start: startOfMonth(minDate), end: endOfMonth(maxDate) });

        return months.map(month => {
            const monthEntries = entries.filter(e => {
                const entryDate = new Date(e.created_at);
                return entryDate.getMonth() === month.getMonth() && entryDate.getFullYear() === month.getFullYear();
            });

            const income = monthEntries
                .filter(e => e.entry_type === "INCOME")
                .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

            const expenses = monthEntries
                .filter(e => e.entry_type === "EXPENSE")
                .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

            return {
                month: format(month, "MMM yyyy"),
                Income: income,
                Expenses: expenses,
                Net: income - expenses,
            };
        });
    }, [entries]);

    const colors = {
        grid: isDark ? "#334155" : "#e2e8f0",
        text: isDark ? "#f1f5f9" : "#020817",
        tooltipBg: isDark ? "#1e293b" : "#ffffff",
        tooltipText: isDark ? "#f1f5f9" : "#020817",
        income: isDark ? "#34d399" : "#10b981",
        expenses: isDark ? "#f87171" : "#ef4444",
        net: isDark ? "#60a5fa" : "#3b82f6",
    };

    const formatYAxis = (value: number) => {
        if (value >= 1000000) return `৳${(value / 1000000).toFixed(1)}M`;
        if (value >= 1000) return `৳${(value / 1000).toFixed(1)}K`;
        return `৳${value}`;
    };

    if (chartData.length === 0) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground">
                No data available for the selected period
            </div>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} strokeOpacity={0.3} vertical={false} />
                <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: colors.text, opacity: 0.7 }}
                    stroke={colors.grid}
                    axisLine={{ stroke: colors.grid, strokeOpacity: 0.5 }}
                    tickLine={false}
                />
                <YAxis
                    tick={{ fontSize: 11, fill: colors.text, opacity: 0.7 }}
                    stroke={colors.grid}
                    tickFormatter={formatYAxis}
                    axisLine={false}
                    tickLine={false}
                    width={60}
                />
                <Tooltip
                    formatter={(value: number) => [formatCurrency(value), ""]}
                    contentStyle={{
                        backgroundColor: colors.tooltipBg,
                        border: `1px solid ${colors.grid}`,
                        borderRadius: "6px",
                        color: colors.tooltipText,
                        fontSize: "12px",
                        padding: "8px 12px",
                    }}
                />
                <Legend
                    wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                    iconSize={10}
                    iconType="circle"
                />
                <Bar dataKey="Income" fill={colors.income} radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="Expenses" fill={colors.expenses} radius={[4, 4, 0, 0]} name="Expenses" />
                <Bar dataKey="Net" fill={colors.net} radius={[4, 4, 0, 0]} name="Net" />
            </BarChart>
        </ResponsiveContainer>
    );
}