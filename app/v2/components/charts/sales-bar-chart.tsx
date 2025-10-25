// app\v1\dashboard\components\charts\sales-bar-chart.tsx

"use client"

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"

interface SalesData {
  date: string
  total_sales: number
}

interface SalesBarChartProps {
  data: SalesData[]
}

export function SalesBarChart({ data }: SalesBarChartProps) {
  // Calculate bar width based on data length
  const barSize = Math.max(30, 300 / Math.max(data.length, 1))
  
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        margin={{
          top: 5,
          right: 20,
          left: -10,
          bottom: 5,
        }}
        barCategoryGap="20%" // Adds space between categories
        barGap={2} // Space between bars in same category
      >
        <CartesianGrid
          strokeDasharray="3 3"
          className="stroke-border/80"
        />
        <XAxis
          dataKey="date"
          className="text-muted-foreground"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => {
            const date = new Date(value)
            // Show month name for single data point
            if (data.length <= 3) {
              return date.toLocaleDateString('en-US', { month: 'short' })
            }
            return date.getDate().toString()
          }}
        />
        <YAxis
          className="text-muted-foreground"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `Tk${value}`}
        />
        <Tooltip
          cursor={{ fill: "hsl(var(--muted))" }}
          content={({ active, payload, label }) => {
            if (active && payload && payload.length && label) {
              const dateLabel = new Date(label).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })
              
              return (
                <div className="rounded-lg border bg-background p-3 shadow-sm">
                  <div className="text-sm text-muted-foreground">
                    {dateLabel}
                  </div>
                  <div className="font-medium text-foreground">
                    Tk{payload[0].value}
                  </div>
                </div>
              )
            }
            return null
          }}
        />
        <Bar
          dataKey="total_sales"
          className="fill-primary"
          radius={[4, 4, 0, 0]}
          barSize={barSize} // Control bar width
        />
      </BarChart>
    </ResponsiveContainer>
  )
}