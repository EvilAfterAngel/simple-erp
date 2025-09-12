'use client';

import { useEffect, useState } from 'react';
import { getDashboardSummary, getRecentAttendance, getMonthlySummary } from './actions/dashboardActions';
import { DashboardStats, RecentAttendance, MonthlySummary } from './types/dashboardTypes';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';
import { Users, UserCheck, UserX, Clock, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function HRDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentAttendance, setRecentAttendance] = useState<RecentAttendance[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlySummary[]>([]); 
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setIsLoading(true);
        setError(null);
        const [summaryData, attendanceData, monthlySummaryData] = await Promise.all([
          getDashboardSummary(),
          getRecentAttendance(),
          getMonthlySummary(),
        ]);

        setStats(summaryData);
        setRecentAttendance(attendanceData);
        setMonthlyData(monthlySummaryData);

      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred while fetching data.';
        setError(errorMessage);
        console.error("Dashboard fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, []);

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Dashboard</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  const statsCards = [
    { title: "Total Employees", value: stats?.total_employees, icon: Users, color: "text-indigo-600", bg: "bg-indigo-50" },
    { title: "Present Today", value: stats?.present_today, icon: UserCheck, color: "text-emerald-600", bg: "bg-emerald-50" },
    { title: "Absent Today", value: stats?.absent_today, icon: UserX, color: "text-rose-600", bg: "bg-rose-50" },
    { title: "Late Today", value: stats?.late_today, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
  ];

  const getStatusColor = (status: string) => {
    if (status.toLowerCase().includes('on time')) return "bg-emerald-100 text-emerald-800";
    if (status.toLowerCase().includes('late')) return "bg-amber-100 text-amber-800";
    if (status.toLowerCase().includes('absent')) return "bg-rose-100 text-rose-800";
    return "bg-gray-100 text-gray-800";
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:p-6 min-h-screen">
      {/* Top Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat, index) => (
          <Card key={index} className="border border-gray-200 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <div className={cn("p-2 rounded-lg", stat.bg)}>
                <stat.icon className={cn("h-4 w-4", stat.color)} />
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-1/2" />
              ) : (
                <div className="text-2xl font-bold">{stat.value}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4 border border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              // Skeletons for loading state
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex justify-between items-center py-3 border-b border-gray-100">
                  <div>
                    <Skeleton className="h-5 w-24 mb-1" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))
            ) : recentAttendance.length > 0 ? (
              recentAttendance.map((person, index) => (
                <div key={index} className="flex justify-between items-center py-3 border-b border-gray-100 last:border-b-0">
                  <div>
                    <p className="font-medium">{person.employee_name}</p>
                    <p className="text-sm">
                      {person.employee_emp_id} - {person.clock_in_time_display || "No Clock In"}
                    </p>
                  </div>
                  <span className={cn("px-3 py-1 rounded-full text-xs font-medium", getStatusColor(person.attendance_status_display))}>
                    {person.attendance_status_display}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-center py-4">No recent attendance records found.</p>
            )}
          </CardContent>
        </Card>
        
        <Card className="lg:col-span-3 border border-gray-200 shadow-sm">
            <CardHeader>
                <CardTitle>Monthly Hours Overview</CardTitle>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <Skeleton className="h-[300px] w-full" />
                ) : (
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={monthlyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis 
                              dataKey="month" 
                              stroke="#6b7280" 
                              fontSize={12} 
                              tickLine={false} 
                              axisLine={false} 
                            />
                            <YAxis 
                              stroke="#6b7280" 
                              fontSize={12} 
                              tickLine={false} 
                              axisLine={false} 
                              tickFormatter={(value) => `${value}`} 
                            />
                            <Tooltip 
                              contentStyle={{
                                backgroundColor: "white",
                                border: "1px solid #e5e7eb",
                                borderRadius: "0.5rem",
                                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
                              }}
                            />
                            <Legend 
                              wrapperStyle={{fontSize: "12px"}}
                            />
                            <Bar 
                              dataKey="Total Hours" 
                              name="Total Hours" 
                              fill="#4f46e5" 
                              radius={[4, 4, 0, 0]} 
                            />
                            <Bar 
                              dataKey="Overtime" 
                              name="Overtime Hours" 
                              fill="#10b981" 
                              radius={[4, 4, 0, 0]} 
                            />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}