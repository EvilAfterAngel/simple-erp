'use client';

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { QuotationStatusData } from '../../types/DashboardTypes';

interface QuotationStatusChartProps {
  data: QuotationStatusData[];
}

export function QuotationStatusChart({ data }: QuotationStatusChartProps) {
  const formattedData = data.map(item => ({
    ...item,
    // Format month for display on the X-axis
    month: new Date(item.month).toLocaleDateString('en-US', { month: 'short' }),
  }));

  return (
    // --- MODIFICATION: Height changed from 350 to 300 ---
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={formattedData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="month"
          stroke="#888888"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="#888888"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${value}`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--background))',
            borderColor: 'hsl(var(--border))',
          }}
        />
        <Legend />
        <Bar dataKey="total_created" name="Created" fill="hsl(var(--foreground))" radius={[4, 4, 0, 0]} />
        <Bar dataKey="total_successful" name="Successful" fill="#22c55e" radius={[4, 4, 0, 0]} />
        <Bar dataKey="total_unsuccessful" name="Unsuccessful" fill="#ef4444" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}