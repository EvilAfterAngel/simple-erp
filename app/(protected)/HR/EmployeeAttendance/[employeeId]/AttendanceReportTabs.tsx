//app\(protected)\HR\EmployeeAttendance\[employeeId]\AttendanceReportTabs.tsx
"use client";

import { useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { format, startOfMonth, endOfMonth } from 'date-fns';

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Loader2 } from 'lucide-react';

interface AttendanceReportTabsProps {
  employeeId: number;
}

export default function AttendanceReportTabs({ employeeId }: AttendanceReportTabsProps) {
  const router = useRouter();
  const pathname = usePathname(); 
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();
  
  const [selectedYear, setSelectedYear] = useState(() => {
    const startDateParam = searchParams.get('start_date');
    return startDateParam ? String(new Date(startDateParam.replace(/-/g, '/')).getFullYear()) : String(currentYear);
  });
  
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const startDateParam = searchParams.get('start_date');
    return startDateParam ? String(new Date(startDateParam.replace(/-/g, '/')).getMonth()) : String(currentMonth);
  });

  const handleMonthlyReportFetch = () => {
    setIsLoading(true);
    const year = parseInt(selectedYear, 10);
    const month = parseInt(selectedMonth, 10);
    
    const firstDay = startOfMonth(new Date(year, month));
    const lastDay = endOfMonth(new Date(year, month));

    const params = new URLSearchParams();
    params.set('start_date', format(firstDay, 'yyyy-MM-dd'));
    params.set('end_date', format(lastDay, 'yyyy-MM-dd'));
    
    router.push(`${pathname}?${params.toString()}`);
  };

  const years = Array.from({ length: 10 }, (_, i) => String(currentYear - i));
  const months = Array.from({ length: 12 }, (_, i) => ({
    value: String(i),
    label: format(new Date(2000, i), 'MMMM'),
  }));
  
  const activeTab = searchParams.get('start_date') ? 'monthly' : 'current';

  return (
    <Tabs value={activeTab} className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="current" onClick={() => router.push(pathname)}>
          Current Month
        </TabsTrigger>
        <TabsTrigger value="monthly">
          Monthly Report
        </TabsTrigger>
      </TabsList>
      <TabsContent value="current">
        <p className="p-4 text-sm text-muted-foreground">
          Showing a report for the current month by default. Select "Monthly Report" to choose a different period.
        </p>
      </TabsContent>
      <TabsContent value="monthly">
        <Card>
          <CardHeader>
            <CardTitle>Select a Month and Year</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Select Month" />
                </SelectTrigger>
                <SelectContent>
                  {months.map(month => (
                    <SelectItem key={month.value} value={month.value}>{month.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Select Year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map(year => (
                    <SelectItem key={year} value={year}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={handleMonthlyReportFetch} disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Generate Report
              </Button>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}