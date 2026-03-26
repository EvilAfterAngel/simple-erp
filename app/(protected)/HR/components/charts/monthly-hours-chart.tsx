//app\(protected)\HR\components\charts\monthly-hours-chart.tsx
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
              --color-total: 221.2 83.2% 53.3%; /* Blue for working hours */
              --color-overtime: 0 84.2% 60.2%;   /* Red for overtime */
            }
            .dark {
              --color-total: 217.2 91.2% 59.8%;
              --color-overtime: 0 72.2% 50.6%;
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
        <Legend wrapperStyle={{ fontSize: "12px", paddingTop: '10px' }} />
        {/* Skinny blue bars for working hours */}
        <Bar
          dataKey="Total Hours"
          fill="hsl(var(--color-total))"
          radius={[2, 2, 0, 0]}
          barSize={20} // Makes bars skinny
          opacity={0.8}
        />
        {/* Skinny red bars for overtime */}
        <Bar
          dataKey="Overtime"
          fill="hsl(var(--color-overtime))"
          radius={[2, 2, 0, 0]}
          barSize={20} // Makes bars skinny
          opacity={0.8}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}