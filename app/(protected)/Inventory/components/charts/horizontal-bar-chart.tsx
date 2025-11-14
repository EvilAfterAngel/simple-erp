// app/Inventory/inventory/dashboard/components/charts/horizontal-bar-chart.tsx
"use client"

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"

const formatCurrency = (amount: number | null | undefined): string => {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount ?? '0') : amount ?? 0;
   if (isNaN(numericAmount)) {
      return 'Tk 0.00';
   }
  return `Tk ${numericAmount.toFixed(2)}`;
};

interface HorizontalBarChartProps {
  data: any[]
  dataKey: string
  nameKey: string
  valueFormatter?: (value: number) => string
}

export function HorizontalBarChart({ 
  data, 
  dataKey, 
  nameKey,
  valueFormatter = formatCurrency,
}: HorizontalBarChartProps) {
  
  const chartData = data
    .map(item => ({
      name: item[nameKey] as string,
      value: parseFloat(item[dataKey] as any) || 0
    }))
    .sort((a, b) => a.value - b.value);

  return (
    <ResponsiveContainer width="100%" height={chartData.length * 40 + 50 || 300}>
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{
          top: 10,
          right: 30,
          left: 0,
          bottom: 5,
        }}
        barCategoryGap="20%"
        barGap={2}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          className="stroke-border/80"
          horizontal={false}
        />
        <XAxis
          type="number"
          dataKey="value"
          className="text-muted-foreground"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={valueFormatter}
        />
        <YAxis
          dataKey="name"
          type="category"
          className="text-muted-foreground"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          width={100}
        />
        <Tooltip
          cursor={{ fill: "hsl(var(--muted))", opacity: 0.3 }}
          content={({ active, payload, label }) => {
            if (active && payload && payload.length && label) {
              return (
                <div className="rounded-lg border bg-background p-3 shadow-sm">
                  <div className="text-sm text-muted-foreground">
                    {label}
                  </div>
                  <div className="font-medium text-foreground">
                    {valueFormatter(payload[0].payload.value as number)} 
                  </div>
                </div>
              )
            }
            return null
          }}
        />
        <Bar
          dataKey="value"
          className="fill-primary"
          radius={[0, 4, 4, 0]}
          barSize={25}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}