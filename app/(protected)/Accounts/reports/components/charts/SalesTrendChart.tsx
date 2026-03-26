// app/(protected)/Accounts/features/reports/components/charts/SalesTrendChart.tsx
"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

interface SalesTrendChartProps {
    data: Array<{ date: string; sales: number }>;
    height?: number;
}

export function SalesTrendChart({ data, height = 250 }: SalesTrendChartProps) {
    const { theme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [chartColors, setChartColors] = useState({
        grid: "#e2e8f0",
        text: "#020817",
        tooltipBg: "#ffffff",
        tooltipText: "#020817",
        linePrimary: "#3b82f6",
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
                linePrimary: isDark ? "#60a5fa" : "#3b82f6",
            });
        };
        getColors();
    }, [currentTheme]);

    const formattedData = data.map((item) => ({
        ...item,
        formattedDate: new Date(item.date).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        }),
    }));

    if (!mounted) {
        return <div className="flex items-center justify-center h-full">Loading chart...</div>;
    }

    return (
        <ResponsiveContainer width="100%" height={height}>
            <LineChart data={formattedData} margin={{ top: 10, right: 15, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} strokeOpacity={0.3} vertical={false} />
                <XAxis
                    dataKey="formattedDate"
                    stroke={chartColors.text}
                    strokeOpacity={0.7}
                    tick={{ fontSize: 11, fill: chartColors.text, opacity: 0.7 }}
                    tickMargin={8}
                    axisLine={{ stroke: chartColors.grid, strokeOpacity: 0.5 }}
                    tickLine={false}
                />
                <YAxis
                    stroke={chartColors.text}
                    strokeOpacity={0.7}
                    tick={{ fontSize: 11, fill: chartColors.text, opacity: 0.7 }}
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
                    contentStyle={{
                        backgroundColor: chartColors.tooltipBg,
                        border: `1px solid ${chartColors.grid}`,
                        borderRadius: "6px",
                        color: chartColors.tooltipText,
                        fontSize: "12px",
                        padding: "8px 12px",
                    }}
                    formatter={(value: number) => [`৳${value.toLocaleString()}`, "Sales"]}
                    labelFormatter={(label) => label}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} iconSize={10} iconType="circle" />
                <Line
                    type="monotone"
                    dataKey="sales"
                    stroke={chartColors.linePrimary}
                    strokeWidth={2}
                    dot={{ r: 4, fill: chartColors.linePrimary, strokeWidth: 1, stroke: chartColors.tooltipBg }}
                    activeDot={{ r: 6, fill: chartColors.linePrimary }}
                    name="Sales"
                />
            </LineChart>
        </ResponsiveContainer>
    );
}