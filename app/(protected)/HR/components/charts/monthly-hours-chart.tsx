'use client'

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type MonthlyHoursChartProps = {
  data: {
    month: string
    "Total Hours": number
    Overtime: number
  }[]
}

export function MonthlyHoursChart({ data }: MonthlyHoursChartProps) {
  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={data}>
        <defs>
          <style type="text/css">{`
            :root {
              --color-total: 84 48% 52%;
              --color-overtime: 142.1 76.2% 36.3%;
            }
            .dark {
              --color-total: 80.6 88.3% 51.2%;
              --color-overtime: 142.1 70.6% 45.3%;
            }
          `}</style>
        </defs>
        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.5} />
        <XAxis
          dataKey="month"
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${value}h`}
        />
        <Tooltip
          cursor={{ fill: 'hsl(var(--muted))' }}
          contentStyle={{
            backgroundColor: "hsl(var(--background))",
            borderColor: "hsl(var(--border))",
            borderRadius: "var(--radius)",
          }}
        />
        <Legend wrapperStyle={{fontSize: "12px", paddingTop: '10px'}}/>
        <Bar dataKey="Total Hours" fill="hsl(var(--color-total))" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Overtime" fill="hsl(var(--color-overtime))" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}