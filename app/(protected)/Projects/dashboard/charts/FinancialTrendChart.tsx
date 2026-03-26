// Projects/dashboard/charts/FinancialTrendChart.tsx
"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProjectMonthlyData } from "@/app/(protected)/Projects/types/dashboard-types";
import { formatCurrency } from "@/lib/utils/utils";


interface FinancialTrendChartProps {
    data: ProjectMonthlyData[];
    title?: string;
    description?: string;
    height?: number;
}

export function FinancialTrendChart({
    data,
    title = "Financial Trends",
    description = "Income, Expenses and Net trend over time",
    height = 350
}: FinancialTrendChartProps) {
    const { theme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [chartColors, setChartColors] = useState({
        grid: "#e2e8f0",
        text: "#020817",
        tooltipBg: "#ffffff",
        tooltipText: "#020817",
        income: "#10b981",
        expenses: "#ef4444",
        net: "#3b82f6",
    });

    const currentTheme = resolvedTheme || theme || "light";

    useEffect(() => {
        setMounted(true);
        const getColors = () => {
            const isDark = currentTheme === "dark";
            setChartColors({
                grid: isDark ? "#334155" : "#e2e8f0",
                text: isDark ? "#f1f5f9" : "#020817",
                tooltipBg: isDark ? "#1e293b" : "#ffffff",
                tooltipText: isDark ? "#f1f5f9" : "#020817",
                income: isDark ? "#34d399" : "#10b981",
                expenses: isDark ? "#f87171" : "#ef4444",
                net: isDark ? "#60a5fa" : "#3b82f6",
            });
        };
        getColors();
    }, [currentTheme]);

    if (!mounted) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">{title}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center" style={{ height }}>
                    <div className="animate-pulse text-muted-foreground">Loading chart...</div>
                </CardContent>
            </Card>
        );
    }

    const chartData = data.map(item => ({
        ...item,
        formattedMonth: item.month,
    }));

    const formatYAxis = (value: number) => {
        if (value >= 1000000) return `৳${(value / 1000000).toFixed(1)}M`;
        if (value >= 1000) return `৳${(value / 1000).toFixed(1)}K`;
        return `৳${value}`;
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                <div style={{ height }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} strokeOpacity={0.3} vertical={false} />
                            <XAxis
                                dataKey="formattedMonth"
                                tick={{ fontSize: 11, fill: chartColors.text, opacity: 0.7 }}
                                stroke={chartColors.grid}
                                axisLine={{ stroke: chartColors.grid, strokeOpacity: 0.5 }}
                                tickLine={false}
                            />
                            <YAxis
                                tick={{ fontSize: 11, fill: chartColors.text, opacity: 0.7 }}
                                stroke={chartColors.grid}
                                tickFormatter={formatYAxis}
                                axisLine={false}
                                tickLine={false}
                                width={60}
                            />
                            <Tooltip
                                formatter={(value: number) => [formatCurrency(value), ""]}
                                contentStyle={{
                                    backgroundColor: chartColors.tooltipBg,
                                    border: `1px solid ${chartColors.grid}`,
                                    borderRadius: "6px",
                                    color: chartColors.tooltipText,
                                    fontSize: "12px",
                                    padding: "8px 12px",
                                }}
                            />
                            <Legend
                                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                                iconSize={10}
                                iconType="circle"
                            />
                            <Line
                                type="monotone"
                                dataKey="Income"
                                stroke={chartColors.income}
                                strokeWidth={2}
                                dot={{ r: 4, fill: chartColors.income, strokeWidth: 1, stroke: chartColors.tooltipBg }}
                                activeDot={{ r: 6, fill: chartColors.income }}
                                name="Income"
                            />
                            <Line
                                type="monotone"
                                dataKey="Expenses"
                                stroke={chartColors.expenses}
                                strokeWidth={2}
                                dot={{ r: 4, fill: chartColors.expenses, strokeWidth: 1, stroke: chartColors.tooltipBg }}
                                activeDot={{ r: 6, fill: chartColors.expenses }}
                                name="Expenses"
                            />
                            <Line
                                type="monotone"
                                dataKey="Net"
                                stroke={chartColors.net}
                                strokeWidth={2}
                                dot={{ r: 4, fill: chartColors.net, strokeWidth: 1, stroke: chartColors.tooltipBg }}
                                activeDot={{ r: 6, fill: chartColors.net }}
                                name="Net"
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
}