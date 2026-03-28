// app/(protected)/HR/dashboard/page.tsx
import { Metadata } from 'next';
import { AppSidebar } from "@/components/app-sidebar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from '@/lib/utils';
import { 
  Users, UserCheck, UserX, Clock, Calendar, AlertCircle, 
  CheckCircle, XCircle, TrendingUp, Briefcase, Gift, 
  Filter, Download, RefreshCw, MapPin, FileText, Bell
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';

// Import all your missing actions
import { 
  getDashboardSummary, 
  getMonthlySummary, 
  getRecentAttendance 
} from "../actions/dashboardActions";
import {
  fetchApprovalStatistics,
  fetchLeaveRequests,
  fetchHolidayRequests,
  fetchGlobalHolidays,
  fetchMyLeaveBalance,
  fetchEmployees,
  getEmployeeSummaries
} from "../actions/HRactions";
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';

import { HRDashboardStats, MonthlyHoursData, RecentAttendanceRecord } from "../types/dashboardTypes"; 
import { MonthlyHoursChart } from '../components/charts/monthly-hours-chart';
import { getUser } from '@/lib/auth';

const defaultStats: HRDashboardStats = {
  total_employees: 0,
  present_on_end_date: 0,
  absent_on_end_date: 0,
  late_on_end_date: 0,
  total_hours_in_range: 0,
  overtime_hours_in_range: 0,
};


const pathMatchesPattern = (path: string, pattern: string): boolean => {
  if (path === pattern) return true;
  
  if (pattern.endsWith('/*')) {
    const basePattern = pattern.slice(0, -2);
    const requiredStart = basePattern.endsWith('/') ? basePattern : basePattern + '/';
    return path.startsWith(requiredStart);
  }
  
  return path.startsWith(pattern);
};

function hasAccessToRoute(user: any, route: string): boolean {
  if (!user) return false;

  if (user.is_superuser) return true;

  const allowedRoutes = user.allowedRoutes || [];
  
  return allowedRoutes.some((pattern: string) => 
    pathMatchesPattern(route, pattern)
  );
}

function determineAccessLevel(user: any) {
  if (!user) return { hasDashboardAccess: false, hasFullAccess: false };
  
  const hasDashboardAccess = hasAccessToRoute(user, '/HR/dashboard');
  const adminRoutes = [
    '/HR/Attendance-Summary/*',
    '/HR/EmployeeManagement/*',
    '/HR/Payroll/*',
  ];
  
  const hasFullAccess = user.is_superuser || 
    adminRoutes.some(route => hasAccessToRoute(user, route));
  
  return { hasDashboardAccess, hasFullAccess };
}

const getStatusBadgeClass = (status: string) => {
  const lowerStatus = status.toLowerCase();
  if (lowerStatus.includes('on time')) return "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300";
  if (lowerStatus.includes('late')) return "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300";
  if (lowerStatus.includes('absent')) return "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300";
  return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
};


async function getDashboardStats(user: any): Promise<HRDashboardStats> {
  try {
    if (!hasAccessToRoute(user, '/HR/dashboard')) {
      return defaultStats;
    }
    const stats = await getDashboardSummary('2025-12-01', '2025-12-31');
    return {
      total_employees: Number(stats.total_employees) || 0,
      present_on_end_date: Number(stats.present_on_end_date) || 0,
      absent_on_end_date: Number(stats.absent_on_end_date) || 0,
      late_on_end_date: Number(stats.late_on_end_date) || 0,
      total_hours_in_range: Number(stats.total_hours_in_range) || 0,
      overtime_hours_in_range: Number(stats.overtime_hours_in_range) || 0,
    };
  } catch (error) {
    console.error('Failed to fetch dashboard stats:', error);
    return defaultStats;
  }
}

async function getMonthlyHoursData(user: any): Promise<MonthlyHoursData[]> {
  try {
    if (!hasAccessToRoute(user, '/HR/dashboard')) {
      return [];
    }
    const data = await getMonthlySummary('2025-12-01', '2025-12-31');
    return data.map(item => ({
      ...item,
      "Total Hours": Number(item["Total Hours"]) || 0,
      "Overtime": Number(item["Overtime"]) || 0,
    }));
  } catch (error) {
    console.error('Failed to fetch monthly hours data:', error);
    return [];
  }
}

async function getRecentAttendanceData(user: any): Promise<RecentAttendanceRecord[]> {
  try {
    if (!hasAccessToRoute(user, '/HR/dashboard')) {
      return [];
    }
    return await getRecentAttendance('2025-12-01', '2025-12-31');
  } catch (error) {
    console.error('Failed to fetch recent attendance:', error);
    return [];
  }
}

const PendingApprovalsCard = ({ stats, leaves, holidays }: any) => {
  const totalPending = (stats?.pending_leaves || 0) + (stats?.pending_holidays || 0);
  
  return (
    <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Bell className="h-5 w-5 text-amber-600" />
          Pending Approvals
          {totalPending > 0 && (
            <Badge variant="destructive" className="ml-auto">
              {totalPending} New
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-blue-500" />
              <span className="text-sm">Leave Requests</span>
            </div>
            <span className="font-bold">{stats?.pending_leaves || 0}</span>
          </div>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-purple-500" />
              <span className="text-sm">Holiday Requests</span>
            </div>
            <span className="font-bold">{stats?.pending_holidays || 0}</span>
          </div>
          <Progress value={stats?.approval_rate || 0} className="h-2" />
          <p className="text-xs text-muted-foreground mt-2">
            Approval Rate: {stats?.approval_rate || 0}%
          </p>
          
          {/* Show first 2 pending items */}
          <div className="space-y-2 mt-4">
            {leaves?.slice(0, 2).map((leave: any) => (
              <div key={leave.id} className="text-xs p-2 bg-background rounded flex justify-between">
                <span>{leave.employee_name}</span>
                <Badge variant="outline" className="text-xs">{leave.leave_type}</Badge>
              </div>
            ))}
          </div>
          
          <Button variant="outline" size="sm" className="w-full" asChild>
            <a href="/HR/Holidays?tab=leave-request">View All Approvals</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const UpcomingEventsCard = ({ holidays, leaves }: any) => {
  const allEvents = [
    ...(holidays?.map((h: any) => ({ 
      ...h, 
      type: 'holiday',
      date: h.start_date,
      icon: <Gift className="h-4 w-4 text-green-600" />
    })) || []),
    ...(leaves?.map((l: any) => ({ 
      ...l, 
      type: 'leave',
      date: l.start_date,
      employee: l.employee_name,
      icon: <Briefcase className="h-4 w-4 text-blue-600" />
    })) || [])
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
   .slice(0, 5);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Upcoming Events
        </CardTitle>
      </CardHeader>
      <CardContent>
        {allEvents.length > 0 ? (
          <div className="space-y-3">
            {allEvents.map((event, i) => (
              <div key={i} className="flex items-center gap-3 text-sm">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                  {event.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">
                    {event.type === 'holiday' ? event.name : event.employee}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(event.date).toLocaleDateString('en-US', { 
                      month: 'short', day: 'numeric' 
                    })}
                    {event.type === 'holiday' && event.is_paid && ' (Paid)'}
                  </p>
                </div>
                <Badge variant={event.type === 'holiday' ? 'default' : 'outline'}>
                  {event.type}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            No upcoming events
          </p>
        )}
      </CardContent>
    </Card>
  );
};

const BranchPerformanceCard = ({ branches }: any) => {
  return (
    <Card className="col-span-2">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Branch Performance
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {branches?.map((branch: any, index: number) => (
          <div key={branch.id || branch.branch_id || index} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{branch.branch_name}</span>
                <span className="text-muted-foreground">
                  {branch.present_today}/{branch.total_employees} Present
                </span>
              </div>
              <Progress 
                value={(branch.present_today / branch.total_employees) * 100} 
                className="h-2"
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

const LeaveBalanceCard = ({ balance }: any) => {
  const leaveTypes = [
    { key: 'Sick Leave', color: 'bg-blue-500' },
    { key: 'Annual Leave', color: 'bg-green-500' },
    { key: 'Casual Leave', color: 'bg-purple-500' }
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Leave Balances
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {leaveTypes.map((type) => (
            <div key={type.key} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>{type.key}</span>
                <span className="font-medium">
                  {balance?.leave_balance?.remaining[type.key] || 0}/
                  {balance?.leave_balance?.entitlements[type.key] || 0}
                </span>
              </div>
              <Progress 
                value={((balance?.leave_balance?.used[type.key] || 0) / 
                       (balance?.leave_balance?.entitlements[type.key] || 1)) * 100} 
                className="h-2"
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

const TopEmployeesCard = ({ employees }: any) => {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Top Performers
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {employees?.map((emp: any, i: number) => (
            <div key={emp.employee_id || i} className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback>
                  {emp.employee_name?.split(' ').map((n: string) => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-sm font-medium">{emp.employee_name}</p>
                <p className="text-xs text-muted-foreground">
                  {emp.total_hours?.toFixed(1)} hours
                </p>
              </div>
              <Badge variant="outline">#{i+1}</Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

const QuickNavigation = ({ user }: { user: any }) => {
  const allNavigationItems = [
    { name: "Attendance Records", path: "/HR/AttendanceRecords", pattern: "/HR/AttendanceRecords/*" },
    { name: "Attendance Devices", path: "/HR/AttendanceDevice", pattern: "/HR/AttendanceDevice/*" },
    { name: "Branch Time Table", path: "/HR/Branch-time-table", pattern: "/HR/Branch-time-table/*" },
    { name: "Employee Schedule", path: "/HR/EmployeeSchedule", pattern: "/HR/EmployeeSchedule/*" },
    { name: "Attendance Summary", path: "/HR/Attendance-Summary", pattern: "/HR/Attendance-Summary/*" },
    { name: "Holidays", path: "/HR/Holidays", pattern: "/HR/Holidays/*" },
    { name: "Payroll", path: "/HR/payroll-management", pattern: "/HR/payroll-management/*" },
  ];

  const navigationItems = allNavigationItems.filter(item => {
    if (user?.is_superuser) return true;
    return hasAccessToRoute(user, item.pattern.replace('/*', ''));
  });
  
  return (
    <div className="bg-muted/50 rounded-xl p-4">
      <h3 className="font-semibold text-lg mb-3 text-muted-foreground">Quick Navigation</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {navigationItems.length > 0 ? (
          navigationItems.map(item => (
            <a 
              key={item.name} 
              href={item.path} 
              className="flex items-center justify-center text-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium h-full"
            >
              {item.name}
            </a>
          ))
        ) : (
          <div className="col-span-full text-center text-muted-foreground py-4">
            No navigation items available for your role
          </div>
        )}
      </div>
    </div>
  );
};

const AccessDenied = () => (
  <div className="flex flex-1 items-center justify-center p-4">
    <div className="text-center">
      <p className="text-lg font-semibold text-muted-foreground mb-2">Access Denied</p>
      <p className="text-sm text-muted-foreground">
        You do not have permission to access the HR Dashboard based on your UI rules.
      </p>
    </div>
  </div>
);

export const metadata: Metadata = {
  title: 'HR Dashboard | Employee Analytics',
  description: 'Central hub for HR analytics, including attendance tracking, employee statistics, and monthly performance overviews.',
  keywords: 'hr dashboard, employee analytics, attendance tracking, human resources, employee performance',
};

export default async function HRDashboard() {
  const currentUser = await getUser();
  if (!currentUser) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <p className="text-lg text-muted-foreground">Please log in to access this page.</p>
      </div>
    );
  }

  const { hasDashboardAccess, hasFullAccess } = determineAccessLevel(currentUser);
  
  // Fetch ALL your data in parallel
  const [
    stats, 
    monthlyHours, 
    recentAttendance,
    approvalStats,
    pendingLeaves,
    pendingHolidays,
    globalHolidays,
    leaveBalance,
    branches,
    topEmployees
  ] = hasDashboardAccess ? await Promise.allSettled([
    getDashboardStats(currentUser),
    getMonthlyHoursData(currentUser),
    getRecentAttendanceData(currentUser),
    fetchApprovalStatistics().catch(() => null),
    fetchLeaveRequests('Pending', 1).catch(() => ({ results: [] })),
    fetchHolidayRequests('Pending', 1).catch(() => ({ results: [] })),
    fetchGlobalHolidays({}).catch(() => ({ results: [] })),
    fetchMyLeaveBalance().catch(() => null),
    getAllBranches().catch(() => []),
    getEmployeeSummaries({ page_size: 5 }).catch(() => ({ results: [] }))
  ]) : [defaultStats, [], [], null, { results: [] }, { results: [] }, { results: [] }, null, [], { results: [] }];

  const getValue = (result: any, defaultValue: any) => 
    result?.status === 'fulfilled' ? result.value : defaultValue;

  const statCards = [
    { title: "Total Employees", value: getValue(stats, defaultStats).total_employees, icon: Users },
    { title: "Present Today", value: getValue(stats, defaultStats).present_on_end_date, icon: UserCheck },
    { title: "Absent Today", value: getValue(stats, defaultStats).absent_on_end_date, icon: UserX },
    { title: "Late Today", value: getValue(stats, defaultStats).late_on_end_date, icon: Clock },
    ...(hasFullAccess ? [
      { title: "Monthly Hours", value: `${getValue(stats, defaultStats).total_hours_in_range.toFixed(1)}h`, icon: Clock },
      { title: "Overtime Hours", value: `${getValue(stats, defaultStats).overtime_hours_in_range.toFixed(1)}h`, icon: Clock },
    ] : []),
  ];

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b">
          <div className="flex items-center gap-2 px-4 w-full">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">HR Department</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Dashboard</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            
            {/* NEW: Dashboard Controls */}
            <div className="ml-auto flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              <Button variant="outline" size="sm">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-4 overflow-y-auto">
          {hasDashboardAccess ? (
            <>
              {/* Row 1: Summary Cards */}
              <div className="grid auto-rows-min gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                {statCards.map(card => (
                  <div key={card.title} className="bg-muted/50 rounded-xl p-4 flex flex-col justify-between">
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-semibold text-muted-foreground text-sm">{card.title}</h3>
                      <card.icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <p className="text-2xl font-bold">{card.value}</p>
                  </div>
                ))}
              </div>

              {/* Row 2: Main Dashboard with Tabs */}
              <Tabs defaultValue="overview" className="space-y-4">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="approvals">Approvals</TabsTrigger>
                  <TabsTrigger value="analytics">Analytics</TabsTrigger>
                  <TabsTrigger value="reports">Reports</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                  {/* Row 2a: Charts and Pending Approvals */}
                  <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
                    <div className="lg:col-span-4 bg-muted/50 rounded-xl p-4">
                      <h2 className="font-semibold text-lg mb-4">Monthly Hours Overview</h2>
                      {getValue(monthlyHours, []).length > 0 ? (
                        <MonthlyHoursChart data={getValue(monthlyHours, [])} />
                      ) : (
                        <div className="flex h-[350px] items-center justify-center text-muted-foreground">
                          No monthly data available
                        </div>
                      )}
                    </div>
                    <div className="lg:col-span-3 space-y-4">
                      <PendingApprovalsCard 
                        stats={getValue(approvalStats, null)}
                        leaves={getValue(pendingLeaves, { results: [] }).results}
                        holidays={getValue(pendingHolidays, { results: [] }).results}
                      />
                      <UpcomingEventsCard 
                        holidays={getValue(globalHolidays, { results: [] }).results}
                        leaves={[]}
                      />
                    </div>
                  </div>

                  {/* Row 2b: Additional Metrics */}
                  <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
                    <div className="lg:col-span-2">
                      <LeaveBalanceCard balance={getValue(leaveBalance, null)} />
                    </div>
                    <div className="lg:col-span-3">
                      <BranchPerformanceCard branches={getValue(branches, []).slice(0, 3)} />
                    </div>
                    <div className="lg:col-span-2">
                      <TopEmployeesCard employees={getValue(topEmployees, { results: [] }).results} />
                    </div>
                  </div>

                  {/* Row 2c: Recent Activity */}
                  <div className="bg-muted/50 rounded-xl p-4">
                    <h2 className="font-semibold text-lg mb-4">Recent Activity</h2>
                    {getValue(recentAttendance, []).length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-2">
                        {getValue(recentAttendance, []).map((person: any, index: number) => (
                          <div key={index} className="flex justify-between items-center p-3 bg-background rounded-lg">
                            <div>
                              <p className="font-medium text-sm">{person.employee_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {person.employee_emp_id} - {person.clock_in_time_display || "N/A"}
                              </p>
                            </div>
                            <span className={cn("px-2.5 py-1 rounded-full text-xs font-semibold", 
                              getStatusBadgeClass(person.attendance_status_display))}>
                              {person.attendance_status_display}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-[200px] text-muted-foreground">
                        No recent attendance records found
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="approvals" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Approval Queue</CardTitle>
                      <CardDescription>Manage pending leave and holiday requests</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {/* Add approval management UI here */}
                      <p className="text-muted-foreground">Approval queue content...</p>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="analytics" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Advanced Analytics</CardTitle>
                      <CardDescription>Deep dive into attendance patterns</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {/* Add analytics UI here */}
                      <p className="text-muted-foreground">Analytics content...</p>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="reports" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Reports</CardTitle>
                      <CardDescription>Generate and export reports</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {/* Add reports UI here */}
                      <p className="text-muted-foreground">Reports content...</p>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>

              {/* Row 3: Quick Navigation (moved to bottom) */}
              <QuickNavigation user={currentUser} />
            </>
          ) : (
            <AccessDenied />
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}