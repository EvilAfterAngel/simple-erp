'use client';
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface CashFlowData {
  name: string;
  inflow: number;
  outflow: number;
}

interface CashFlowChartProps {
  data: CashFlowData[];
  height?: number | string;
}

export function CashFlowChart({ data, height = 250 }: CashFlowChartProps) {
  // Calculate net cash flow
  const totalNet = data.reduce((sum, item) => sum + (item.inflow - item.outflow), 0);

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
  const inflowColor = getCSSVariable('--chart-2');
  const outflowColor = getCSSVariable('--chart-5');
  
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

  return (
    <div className="w-full flex flex-col" style={{ height: `${chartHeight}px` }}>
      {/* Compact net flow indicator */}
      <div className="mb-1 text-xs text-muted-foreground">
        Net: 
        <span className={`ml-1 font-semibold ${totalNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {totalNet >= 0 ? '+' : ''}{totalNet.toLocaleString('en-US', { 
            style: 'currency', 
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
          })}
        </span>
      </div>
      
      <ResponsiveContainer width="100%" height="100%">
        <BarChart 
          data={data} 
          margin={{ 
            top: chartHeight <= 200 ? 5 : 10, 
            right: 15, 
            left: 0, 
            bottom: chartHeight <= 200 ? 10 : 15 
          }}
          barSize={barSize}
          barGap={3}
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
            width={chartHeight <= 200 ? 40 : 50}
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
              name === 'inflow' ? 'Inflow' : 'Outflow'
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
          />
          
          {/* Inflow bar */}
          <Bar 
            dataKey="inflow" 
            fill={inflowColor}
            radius={[3, 3, 0, 0]} 
            name="Inflow"
          />
          
          {/* Outflow bar */}
          <Bar 
            dataKey="outflow" 
            fill={outflowColor}
            radius={[3, 3, 0, 0]} 
            name="Outflow"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}