"use client"

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"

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
  valueFormatter = (value) => `Tk${value}`
}: HorizontalBarChartProps) {
  
  const chartData = data.map(item => ({
    name: item[nameKey],
    value: parseFloat(item[dataKey] as any) || 0
  })).sort((a, b) => (a.value as number) - (b.value as number))

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{
          top: 5,
          right: 20,
          left: -10,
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
          width={80}
        />
        <Tooltip
          cursor={{ fill: "hsl(var(--muted))" }}
          content={({ active, payload, label }) => {
            if (active && payload && payload.length && label) {
              return (
                <div className="rounded-lg border bg-background p-3 shadow-sm">
                  <div className="text-sm text-muted-foreground">
                    {label}
                  </div>
                  <div className="font-medium text-foreground">
                    {valueFormatter(payload[0].value as number)}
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