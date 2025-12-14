'use client';
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface ArApData {
  name: string;
  value: number;
}

interface ArApChartProps {
  data: ArApData[];
  height?: number | string;
}

export function ArApChart({ data, height = 250 }: ArApChartProps) {
  // Process data to easily access A/R and A/P values
  const arData = data.find(d => d.name === 'Accounts Receivable');
  const apData = data.find(d => d.name === 'Accounts Payable');
  
  const totalAR = arData ? arData.value : 0;
  const totalAP = apData ? apData.value : 0;
  const workingCapital = totalAR - totalAP;

  // Chart data for side-by-side bars
  const chartData = [
    { name: 'Financials', 'A/R': totalAR, 'A/P': totalAP }
  ];

  // Get CSS variables from your theme
  const getCSSVariable = (variableName: string) => {
    if (typeof window !== 'undefined') {
      return getComputedStyle(document.documentElement)
        .getPropertyValue(variableName)
        .trim() || '#000000';
    }
    return '#000000';
  };

  // Use your theme's chart colors
  const arColor = getCSSVariable('--chart-1');
  const apColor = getCSSVariable('--chart-3');
  
  // Theme-aware colors
  const gridColor = getCSSVariable('--border');
  const textColor = getCSSVariable('--foreground');
  const tooltipBg = getCSSVariable('--popover');
  const tooltipBorder = getCSSVariable('--border');
  const tooltipTextColor = getCSSVariable('--popover-foreground');

  // Calculate dynamic height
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
  
  // Adjust sizes based on chart height
  const getFontSize = (): number => {
    if (chartHeight <= 200) return 10;
    if (chartHeight <= 250) return 11;
    if (chartHeight <= 300) return 12;
    return 13;
  };
  
  const getBarSize = (): number => {
    if (chartHeight <= 200) return 30;
    if (chartHeight <= 250) return 35;
    if (chartHeight <= 300) return 40;
    return 45;
  };
  
  const fontSize = getFontSize();
  const barSize = getBarSize();

  // Format large numbers for display
  const formatLargeNumber = (value: number): string => {
    if (value >= 1000000) return `TK-${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `TK-${(value / 1000).toFixed(1)}K`;
    return `TK-${value}`;
  };

  return (
    <div className="w-full flex flex-col" style={{ height: `${chartHeight}px` }}>
      {/* Compact working capital indicator */}
      <div className="mb-1 text-xs text-muted-foreground">
        Working Capital: 
        <span className={`ml-1 font-semibold ${workingCapital >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {workingCapital >= 0 ? '+' : ''}{workingCapital.toLocaleString('en-US', { 
            style: 'currency', 
            currency: 'BDT',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0 
          })}
        </span>
      </div>
      
      <ResponsiveContainer width="100%" height="100%">
        <BarChart 
          data={chartData} 
          margin={{ 
            top: chartHeight <= 200 ? 5 : 10, 
            right: 15, 
            left: 0, 
            bottom: chartHeight <= 200 ? 10 : 15 
          }}
          barSize={barSize}
          barGap={2}
        >
          <CartesianGrid 
            strokeDasharray="2 2" 
            stroke={gridColor}
            opacity={0.3}
            vertical={false}
          />
          <XAxis 
            dataKey="name" 
            tick={{ 
              fontSize: Math.max(10, fontSize - 1),
              fill: textColor,
              opacity: 0.7
            }}
            stroke={gridColor}
            axisLine={{ 
              stroke: gridColor,
              strokeOpacity: 0.5 
            }}
            tickLine={false}
            height={chartHeight <= 200 ? 20 : 25}
          />
          <YAxis 
            tick={{ 
              fontSize: Math.max(10, fontSize - 1),
              fill: textColor,
              opacity: 0.7
            }}
            stroke={gridColor}
            axisLine={{ 
              stroke: gridColor,
              strokeOpacity: 0.5 
            }}
            tickLine={false}
            width={chartHeight <= 200 ? 35 : 45}
            tickFormatter={(value) => {
              if (value >= 1000000) return `TK-${(value / 1000000).toFixed(1)}M`;
              if (value >= 1000) return `TK-${(value / 1000).toFixed(1)}K`;
              return `TK-${value}`;
            }}
          />
          <Tooltip 
            formatter={(value: number, name: string) => [
              `TK-${value.toLocaleString('en-US', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              })}`, 
              name === 'A/R' ? 'Accounts Receivable' : 'Accounts Payable'
            ]}
            contentStyle={{ 
              backgroundColor: tooltipBg,
              color: tooltipTextColor,
              border: `1px solid ${tooltipBorder}`,
              borderRadius: '6px',
              fontSize: `${fontSize}px`,
              padding: chartHeight <= 200 ? '6px 8px' : '8px 12px',
              boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
            }}
            labelStyle={{ 
              color: textColor,
              fontWeight: 500,
              marginBottom: '3px',
              fontSize: `${fontSize}px`,
            }}
            labelFormatter={() => 'Financial Liquidity'}
            itemStyle={{
              padding: '1px 0',
            }}
          />
          <Legend 
            wrapperStyle={{ 
              fontSize: `${fontSize}px`,
              color: textColor,
              opacity: 0.8,
              paddingTop: chartHeight <= 200 ? '5px' : '8px',
              paddingBottom: chartHeight <= 200 ? '2px' : '5px',
            }}
            iconSize={chartHeight <= 200 ? 10 : 12}
            iconType="circle"
            formatter={(value) => {
              if (value === 'A/R') return 'A/R';
              if (value === 'A/P') return 'A/P';
              return value;
            }}
          />
          
          {/* Bar for Accounts Receivable */}
          <Bar 
            dataKey="A/R" 
            fill={arColor}
            radius={[3, 3, 0, 0]} 
            name="A/R"
          />
          
          {/* Bar for Accounts Payable */}
          <Bar 
            dataKey="A/P" 
            fill={apColor}
            radius={[3, 3, 0, 0]} 
            name="A/P"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}