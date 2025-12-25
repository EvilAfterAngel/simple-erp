// components/charts/SalesTrendChart.tsx
'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

// Helper function to read computed CSS variable values dynamically
const getCssVariableValue = (name: string): string => {
  if (typeof window === 'undefined') return '';
  const rootStyles = getComputedStyle(document.documentElement);
  const value = rootStyles.getPropertyValue(name).trim();
  
  if (!value) {
    const fallbacks: Record<string, string> = {
      '--border': '#e2e8f0',
      '--foreground': '#020817',
      '--chart-1': '#3b82f6',
      '--chart-2': '#10b981',
      '--card': '#ffffff',
      '--card-foreground': '#020817',
      '--color-chart-1': '#3b82f6',
      '--color-chart-2': '#10b981',
    };
    
    const fallbackName = name.startsWith('--color-') ? name.replace('--color-', '--') : name;
    if (fallbackName in fallbacks) return fallbacks[fallbackName];
    
    return '#3b82f6';
  }
  
  return value;
};

// Helper to get chart colors based on theme
const getChartColors = (theme: string) => {
  const isDark = theme === 'dark';
  
  let themeClass = '';
  if (typeof window !== 'undefined') {
    const bodyClasses = document.body.className;
    const themes = ['blue', 'green', 'orange', 'red', 'rose', 'violet', 'yellow'];
    for (const t of themes) {
      if (bodyClasses.includes(`theme-${t}`)) {
        themeClass = t;
        break;
      }
    }
  }
  
  const chart1 = getCssVariableValue('--chart-1');
  const chart2 = getCssVariableValue('--chart-2');
  
  const colors = {
    grid: getCssVariableValue('--border'),
    text: getCssVariableValue('--foreground'),
    tooltipBg: getCssVariableValue('--card'),
    tooltipText: getCssVariableValue('--card-foreground'),
    linePrimary: chart1 || getCssVariableValue('--color-chart-1') || (isDark ? '#60a5fa' : '#3b82f6'),
    lineSecondary: chart2 || getCssVariableValue('--color-chart-2') || (isDark ? '#34d399' : '#10b981'),
  };
  
  return colors;
};

interface SalesTrendChartProps {
  data: Array<{ date: string; sales: number }>;
  height?: number | string;
}

export function SalesTrendChart({ data, height = 250 }: SalesTrendChartProps) {
  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [chartColors, setChartColors] = useState({
    grid: '#e2e8f0',
    text: '#020817',
    tooltipBg: '#ffffff',
    tooltipText: '#020817',
    linePrimary: '#3b82f6',
    lineSecondary: '#10b981',
  });
  
  const currentTheme = resolvedTheme || theme || 'light';
  
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const timeoutId = setTimeout(() => {
      const colors = getChartColors(currentTheme);
      setChartColors(colors);
      setMounted(true);
    }, 50);
    
    return () => clearTimeout(timeoutId);
  }, [currentTheme]);
  
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const observer = new MutationObserver(() => {
      const colors = getChartColors(currentTheme);
      setChartColors(colors);
    });
    
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    
    return () => observer.disconnect();
  }, [currentTheme]);
  
  // Calculate dynamic height for better responsiveness
  const calculateHeight = () => {
    if (typeof height === 'string' && height.includes('px')) {
      return parseInt(height.replace('px', ''));
    }
    if (typeof height === 'string' && height.includes('rem')) {
      return parseInt(height.replace('rem', '')) * 16;
    }
    return typeof height === 'number' ? height : 250;
  };
  
  const chartHeight = calculateHeight();
  
  // Adjust font sizes based on chart height
  const getFontSize = (): number => {
    if (chartHeight <= 200) return 10;
    if (chartHeight <= 250) return 11;
    if (chartHeight <= 300) return 12;
    return 13;
  };
  
  // Adjust dot sizes based on chart height
  const getDotSize = (): number => {
    if (chartHeight <= 200) return 3;
    if (chartHeight <= 250) return 4;
    if (chartHeight <= 300) return 4;
    return 5;
  };
  
  const fontSize = getFontSize();
  const dotSize = getDotSize();
  
  if (!mounted) {
    return (
      <div 
        className="w-full flex items-center justify-center bg-muted/20 rounded-md"
        style={{ height: `${chartHeight}px` }}
      >
        <div className="text-muted-foreground text-sm">Loading chart...</div>
      </div>
    );
  }
  
  // Format data for better display
  const formattedData = data.map(item => ({
    ...item,
    formattedDate: new Date(item.date).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    })
  }));
  
  return (
    <div className="w-full" style={{ height: `${chartHeight}px` }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart 
          data={formattedData}
          margin={{
            top: 10,
            right: 15,
            left: 0,
            bottom: chartHeight <= 200 ? 10 : 20,
          }}
        >
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke={chartColors.grid}
            strokeOpacity={0.3}
            vertical={false}
          />
          <XAxis 
            dataKey="formattedDate" 
            stroke={chartColors.text}
            strokeOpacity={0.7}
            tick={{ 
              fontSize: Math.max(10, fontSize - 1),
              fill: chartColors.text,
              opacity: 0.7
            }}
            tickMargin={chartHeight <= 200 ? 5 : 8}
            axisLine={{ stroke: chartColors.grid, strokeOpacity: 0.5 }}
            tickLine={false}
          />
          <YAxis 
            stroke={chartColors.text}
            strokeOpacity={0.7}
            tick={{ 
              fontSize: Math.max(10, fontSize - 1),
              fill: chartColors.text,
              opacity: 0.7
            }}
            tickFormatter={(value) => {
              if (value >= 1000000) return `TK-${(value / 1000000).toFixed(1)}M`;
              if (value >= 1000) return `TK-${(value / 1000).toFixed(1)}K`;
              return `TK-${value}`;
            }}
            axisLine={false}
            tickLine={false}
            width={chartHeight <= 200 ? 40 : 50}
          />
          <Tooltip 
            contentStyle={{
              backgroundColor: chartColors.tooltipBg,
              border: `1px solid ${chartColors.grid}`,
              borderRadius: '6px',
              color: chartColors.tooltipText,
              fontSize: `${fontSize}px`,
              padding: chartHeight <= 200 ? '6px 8px' : '8px 12px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            }}
            formatter={(value: number) => [
              `TK-${value.toLocaleString('en-US', { 
                minimumFractionDigits: 0,
                maximumFractionDigits: 0 
              })}`,
              'Sales'
            ]}
            labelStyle={{ 
              fontWeight: 'bold',
              marginBottom: '4px',
              fontSize: `${fontSize}px`,
            }}
            labelFormatter={(label, payload) => {
              if (payload && payload.length > 0) {
                const originalDate = payload[0]?.payload?.date || label;
                return new Date(originalDate).toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric' 
                });
              }
              return label;
            }}
            itemStyle={{
              padding: '2px 0',
            }}
          />
          <Legend 
            wrapperStyle={{
              color: chartColors.text,
              opacity: 0.8,
              fontSize: `${fontSize}px`,
              paddingTop: '8px',
              paddingBottom: chartHeight <= 200 ? '0' : '5px',
            }}
            iconSize={chartHeight <= 200 ? 10 : 12}
            iconType="circle"
          />
          <Line 
            type="monotone" 
            dataKey="sales" 
            stroke={chartColors.linePrimary} 
            strokeWidth={chartHeight <= 200 ? 1.5 : 2}
            dot={{ 
              r: dotSize, 
              fill: chartColors.linePrimary,
              strokeWidth: 1,
              stroke: chartColors.tooltipBg 
            }}
            activeDot={{ 
              r: dotSize + 1, 
              fill: chartColors.linePrimary,
              stroke: chartColors.tooltipBg,
              strokeWidth: 2 
            }}
            name="Sales"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}