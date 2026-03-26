// app/(protected)/Accounts/features/reports/components/charts/ProductPerformanceChart.tsx
"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

interface ProductPerformanceChartProps {
    data: Array<{
        product_name: string;
        product_sku: string;
        units_sold: number;
        total_revenue: number;
    }>;
    height?: number;
}

export function ProductPerformanceChart({ data, height = 250 }: ProductPerformanceChartProps) {
    const { theme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [chartColors, setChartColors] = useState({
        grid: "#e2e8f0",
        text: "#020817",
        tooltipBg: "#ffffff",
        tooltipText: "#020817",
        revenue: "#3b82f6",
        units: "#10b981",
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
                revenue: isDark ? "#60a5fa" : "#3b82f6",
                units: isDark ? "#34d399" : "#10b981",
            });
        };
        getColors();
    }, [currentTheme]);

    const chartData = data.map((item) => ({
        name: item.product_name.substring(0, 15) + (item.product_name.length > 15 ? "..." : ""),
        revenue: item.total_revenue,
        units: item.units_sold,
    }));

    if (!mounted) {
        return <div className="flex items-center justify-center h-full">Loading chart...</div>;
    }

    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} strokeOpacity={0.3} />
                <XAxis
                    dataKey="name"
                    stroke={chartColors.text}
                    strokeOpacity={0.7}
                    tick={{ fontSize: 10, fill: chartColors.text, opacity: 0.7 }}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                    interval={0}
                />
                <YAxis
                    yAxisId="left"
                    stroke={chartColors.text}
                    strokeOpacity={0.7}
                    tickFormatter={(value) => {
                        if (value >= 1000000) return `৳${(value / 1000000).toFixed(1)}M`;
                        if (value >= 1000) return `৳${(value / 1000).toFixed(1)}K`;
                        return `৳${value}`;
                    }}
                    width={55}
                />
                <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke={chartColors.text}
                    strokeOpacity={0.7}
                    width={40}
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
                    formatter={(value, name) => {
                        if (name === "revenue") return [`৳${Number(value).toLocaleString()}`, "Revenue"];
                        return [value, "Units Sold"];
                    }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} iconSize={10} iconType="circle" />
                <Bar yAxisId="left" dataKey="revenue" fill={chartColors.revenue} name="Revenue" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="units" fill={chartColors.units} name="Units Sold" radius={[4, 4, 0, 0]} />
            </BarChart>
        </ResponsiveContainer>
    );
}