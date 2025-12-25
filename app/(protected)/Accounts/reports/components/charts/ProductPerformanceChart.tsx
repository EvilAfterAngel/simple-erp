// components/charts/ProductPerformanceChart.tsx
'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { ProductPerformanceReportItem } from '../../types/Types';

// Helper to get CSS variables safely (works on client only)
const getCssVariable = (name: string): string => {
  if (typeof window === 'undefined') return '';
  const rootStyles = getComputedStyle(document.documentElement);
  const value = rootStyles.getPropertyValue(name).trim();
  return value || '';
};

const getChartColorsFromTheme = (theme: string) => {
  // Default light theme colors as fallback
  const defaultColors = {
    grid: '#e2e8f0',
    text: '#020817',
    card: '#ffffff',
    cardForeground: '#020817',
    series1: '#3b82f6', // blue
    series2: '#10b981', // green
  };

  // If we can't get computed styles yet, return defaults
  if (typeof window === 'undefined') return defaultColors;

  try {
    // Get the current theme class from body or root
    const isDark = theme === 'dark';
    const bodyClasses = document.body.className;
    
    // Determine which theme class is active
    let themeClass = '';
    if (bodyClasses.includes('theme-blue')) themeClass = 'theme-blue';
    else if (bodyClasses.includes('theme-green')) themeClass = 'theme-green';
    else if (bodyClasses.includes('theme-orange')) themeClass = 'theme-orange';
    else if (bodyClasses.includes('theme-red')) themeClass = 'theme-red';
    else if (bodyClasses.includes('theme-rose')) themeClass = 'theme-rose';
    else if (bodyClasses.includes('theme-violet')) themeClass = 'theme-violet';
    else if (bodyClasses.includes('theme-yellow')) themeClass = 'theme-yellow';

    // Get colors with theme prefix if available
    const getColor = (colorName: string) => {
      // Try theme-specific variable first
      if (themeClass) {
        const themeColor = getCssVariable(`--${colorName}`);
        if (themeColor) return themeColor;
      }
      // Fall back to base variable
      const baseColor = getCssVariable(`--${colorName}`);
      return baseColor || defaultColors[colorName as keyof typeof defaultColors];
    };

    const colors = {
      grid: getCssVariable(isDark ? '--border' : '--border'),
      text: getCssVariable(isDark ? '--foreground' : '--foreground'),
      card: getCssVariable(isDark ? '--card' : '--card'),
      cardForeground: getCssVariable(isDark ? '--card-foreground' : '--card-foreground'),
      // Use chart colors from theme variables
      series1: getColor('chart-1'),
      series2: getColor('chart-2'),
    };

    return colors;
  } catch (error) {
    console.warn('Error getting theme colors:', error);
    return defaultColors;
  }
};

export function ProductPerformanceChart({ data }: { data: ProductPerformanceReportItem[] }) {
  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  
  // Wait for component to mount to avoid SSR mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Use resolvedTheme if available, otherwise theme
  const currentTheme = resolvedTheme || theme || 'light';
  const colors = getChartColorsFromTheme(currentTheme);
  
  // Prepare chart data
  const chartData = data.slice(0, 5).map(item => ({
    name: item.product_name.substring(0, 15) + (item.product_name.length > 15 ? '...' : ''),
    revenue: item.total_revenue,
    units: item.units_sold,
    product: item,
  }));
  
  // Don't render chart until mounted (client-side only)
  if (!mounted) {
    return (
      <div className="h-[300px] flex items-center justify-center">
        <div className="text-muted-foreground">Loading chart...</div>
      </div>
    );
  }
  
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid 
          strokeDasharray="3 3" 
          stroke={colors.grid}
          strokeOpacity={0.3}
        />
        <XAxis 
          dataKey="name" 
          stroke={colors.text}
          strokeOpacity={0.7}
          angle={-45}
          textAnchor="end"
          height={60}
          fontSize={12}
        />
        <YAxis 
          yAxisId="left"
          stroke={colors.text}
          strokeOpacity={0.7}
          tickFormatter={(value) => `TK${Number(value).toLocaleString()}`} 
        />
        <YAxis 
          yAxisId="right"
          orientation="right"
          stroke={colors.text}
          strokeOpacity={0.7}
        />
        <Tooltip 
          contentStyle={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.grid}`,
            borderRadius: 'var(--radius)',
            color: colors.cardForeground,
            fontSize: '14px',
          }}
          formatter={(value, name) => {
            if (name === 'revenue') return [`TK${Number(value).toLocaleString()}`, 'Revenue'];
            return [value, 'Units Sold'];
          }}
          labelFormatter={(label) => ''}
        />
        <Legend 
          wrapperStyle={{
            color: colors.text,
            opacity: 0.9,
            fontSize: '12px',
          }}
        />
        <Bar 
          yAxisId="left"
          dataKey="revenue" 
          fill={colors.series1}
          name="Revenue"
          radius={[4, 4, 0, 0]}
        />
        <Bar 
          yAxisId="right"
          dataKey="units" 
          fill={colors.series2}
          name="Units Sold"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}