// app/(protected)/Accounts/features/reports/components/charts/CashFlowChart.tsx
"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

interface CashFlowChartProps {
    data: Array<{ name: string; inflow: number; outflow: number }>;
    height?: number;
}

export function CashFlowChart({ data, height = 250 }: CashFlowChartProps) {
    const { theme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [chartColors, setChartColors] = useState({
        grid: "#e2e8f0",
        text: "#020817",
        tooltipBg: "#ffffff",
        tooltipText: "#020817",
        inflow: "#10b981",
        outflow: "#ef4444",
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
                inflow: isDark ? "#34d399" : "#10b981",
                outflow: isDark ? "#f87171" : "#ef4444",
            });
        };
        getColors();
    }, [currentTheme]);

    const totalNet = data.reduce((sum, item) => sum + (item.inflow - item.outflow), 0);

    if (!mounted) {
        return <div className="flex items-center justify-center h-full">Loading chart...</div>;
    }

    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 10, right: 15, left: 0, bottom: 20 }} barSize={60} barGap={3}>
                <CartesianGrid strokeDasharray="2 2" stroke={chartColors.grid} opacity={0.3} vertical={false} />
                <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: chartColors.text, opacity: 0.7 }}
                    stroke={chartColors.grid}
                    axisLine={{ stroke: chartColors.grid, strokeOpacity: 0.5 }}
                    tickLine={false}
                />
                <YAxis
                    tick={{ fontSize: 11, fill: chartColors.text, opacity: 0.7 }}
                    stroke={chartColors.grid}
                    tickFormatter={(value) => {
                        if (value >= 1000000) return `৳${(value / 1000000).toFixed(1)}M`;
                        if (value >= 1000) return `৳${(value / 1000).toFixed(1)}K`;
                        return `৳${value}`;
                    }}
                    axisLine={false}
                    tickLine={false}
                    width={50}
                />
                <Tooltip
                    formatter={(value: number) => [`৳${value.toLocaleString()}`, ""]}
                    contentStyle={{
                        backgroundColor: chartColors.tooltipBg,
                        border: `1px solid ${chartColors.grid}`,
                        borderRadius: "6px",
                        color: chartColors.tooltipText,
                        fontSize: "12px",
                        padding: "8px 12px",
                    }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} iconSize={10} iconType="circle" />
                <Bar dataKey="inflow" fill={chartColors.inflow} radius={[3, 3, 0, 0]} name="Inflow" />
                <Bar dataKey="outflow" fill={chartColors.outflow} radius={[3, 3, 0, 0]} name="Outflow" />
            </BarChart>
        </ResponsiveContainer>
    );
}