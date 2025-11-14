"use client"

import { Pie, PieChart, ResponsiveContainer, Tooltip, Cell, Legend } from "recharts"

interface StockValueData {
  warehouse__warehouse_name: string
  value: number
}

interface StockValuePieChartProps {
  data: StockValueData[]
}

// Theme-aware color palette
const THEME_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))", 
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
]

export function StockValuePieChart({ data }: StockValuePieChartProps) {
  const chartData = data.map(item => ({
    name: item.warehouse__warehouse_name,
    value: parseFloat(item.value as any) || 0,
  }))

  // Custom label renderer
  const renderCustomizedLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent,
    name
  }: any) => {
    if (!percent) return null
    
    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        className="text-xs font-medium"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Tooltip
          cursor={{ fill: "hsl(var(--muted))" }}
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              return (
                <div className="rounded-lg border bg-background p-3 shadow-sm">
                  <div className="text-sm text-muted-foreground">
                    {payload[0]?.name}
                  </div>
                  <div className="font-medium text-foreground">
                    Tk{(payload[0]?.value as number)?.toFixed(2)}
                  </div>
                </div>
              )
            }
            return null
          }}
        />
        <Legend 
          formatter={(value) => (
            <span className="text-muted-foreground text-sm">
              {value}
            </span>
          )}
        />
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={renderCustomizedLabel}
          outerRadius={110}
          fill="#8884d8"
          dataKey="value"
          nameKey="name"
        >
          {chartData.map((entry, index) => (
            <Cell 
              key={`cell-${index}`} 
              fill={THEME_COLORS[index % THEME_COLORS.length]} 
            />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  )
}