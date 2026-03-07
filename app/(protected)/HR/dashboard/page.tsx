// app/(protected)/HR/dashboard/page.tsx
import { Metadata } from 'next';
import { AppSidebar } from "@/components/app-sidebar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from '@/lib/utils';
import { Users, UserCheck, UserX, Clock } from 'lucide-react';

// HR Specific Imports
import { getDashboardSummary, getMonthlySummary, getRecentAttendance } from "../actions/dashboardActions"; 
import { HRDashboardStats, MonthlyHoursData, RecentAttendanceRecord } from "../types/dashboardTypes"; 
import { MonthlyHoursChart } from '../components/charts/monthly-hours-chart';

// Import from your auth system
import { getUser } from '@/lib/auth';

// --- Default Data for Error Handling - UPDATED FIELD NAMES ---
const defaultStats: HRDashboardStats = {
  total_employees: 0,
  present_on_end_date: 0,    // UPDATED: from present_today
  absent_on_end_date: 0,     // UPDATED: from absent_today
  late_on_end_date: 0,       // UPDATED: from late_today
  total_hours_in_range: 0,   // UPDATED: from total_hours_month
  overtime_hours_in_range: 0, // UPDATED: from overtime_hours_month
};

// Helper function to check if a path matches a pattern
const pathMatchesPattern = (path: string, pattern: string): boolean => {
  if (path === pattern) return true;
  
  if (pattern.endsWith('/*')) {
    const basePattern = pattern.slice(0, -2);
    const requiredStart = basePattern.endsWith('/') ? basePattern : basePattern + '/';
    return path.startsWith(requiredStart);
  }
  
  return path.startsWith(pattern);
};

// --- Check if user has access to HR routes ---
function hasAccessToRoute(user: any, route: string): boolean {
  if (!user) return false;
  
  // Superuser has full access
  if (user.is_superuser) return true;
  
  // Check if user has the route in their allowedRoutes
  const allowedRoutes = user.allowedRoutes || [];
  
  return allowedRoutes.some((pattern: string) => 
    pathMatchesPattern(route, pattern)
  );
}

// --- Data Fetching Functions - UPDATED FIELD NAMES ---
async function getDashboardStats(user: any): Promise<HRDashboardStats> {
  try {
    // Check if user has access to HR dashboard
    if (!hasAccessToRoute(user, '/HR/dashboard')) {
      return defaultStats;
    }
    
    // Pass date parameters for December 2025
    const stats = await getDashboardSummary('2025-12-01', '2025-12-31');
    return {
      total_employees: Number(stats.total_employees) || 0,
      present_on_end_date: Number(stats.present_on_end_date) || 0,  // UPDATED
      absent_on_end_date: Number(stats.absent_on_end_date) || 0,    // UPDATED
      late_on_end_date: Number(stats.late_on_end_date) || 0,        // UPDATED
      total_hours_in_range: Number(stats.total_hours_in_range) || 0, // UPDATED
      overtime_hours_in_range: Number(stats.overtime_hours_in_range) || 0, // UPDATED
    };
  } catch (error) {
    console.error('Failed to fetch dashboard stats:', error);
    return defaultStats;
  }
}

async function getMonthlyHoursData(user: any): Promise<MonthlyHoursData[]> {
  try {
    // Check if user has access to HR dashboard monthly data
    if (!hasAccessToRoute(user, '/HR/dashboard')) {
      return [];
    }
    
    // Pass date parameters for December 2025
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
    // Check if user has access to HR dashboard
    if (!hasAccessToRoute(user, '/HR/dashboard')) {
      return [];
    }
    
    // Pass date parameters for December 2025
    return await getRecentAttendance('2025-12-01', '2025-12-31');
  } catch (error) {
    console.error('Failed to fetch recent attendance:', error);
    return [];
  }
}

// --- Metadata for SEO ---
export const metadata: Metadata = {
  title: 'HR Dashboard | Employee Analytics',
  description: 'Central hub for HR analytics, including attendance tracking, employee statistics, and monthly performance overviews.',
  keywords: 'hr dashboard, employee analytics, attendance tracking, human resources, employee performance',
};

// --- Helper Components & Functions ---
const getStatusBadgeClass = (status: string) => {
  const lowerStatus = status.toLowerCase();
  if (lowerStatus.includes('on time')) return "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300";
  if (lowerStatus.includes('late')) return "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300";
  if (lowerStatus.includes('absent')) return "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300";
  return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
};

const QuickNavigation = ({ user }: { user: any }) => {
  // All possible HR navigation items
  const allNavigationItems = [
    { name: "Attendance Records", path: "/HR/AttendanceRecords", pattern: "/HR/AttendanceRecords/*" },
    { name: "Attendance Devices", path: "/HR/AttendanceDevice", pattern: "/HR/AttendanceDevice/*" },
    { name: "Branch Time Table", path: "/HR/Branch-time-table", pattern: "/HR/Branch-time-table/*" },
    { name: "Employee Schedule", path: "/HR/EmployeeSchedule", pattern: "/HR/EmployeeSchedule/*" },
    { name: "Attendance Summary", path: "/HR/Attendance-Summary", pattern: "/HR/Attendance-Summary/*" },
    { name: "Holidays", path: "/HR/Holidays", pattern: "/HR/Holidays/*" },
    { name: "Payroll", path: "/HR/payroll-management", pattern: "/HR/payroll-management/*" },
  ];
  
  // Filter based on user's allowed routes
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

// --- Determine user's access level based on UI rules ---
function determineAccessLevel(user: any) {
  if (!user) return { hasDashboardAccess: false, hasFullAccess: false };
  
  const hasDashboardAccess = hasAccessToRoute(user, '/HR/dashboard');
  
  // Check if user has access to admin/manager specific routes
  const adminRoutes = [
    '/HR/Attendance-Summary/*',
    '/HR/EmployeeManagement/*',
    '/HR/Payroll/*',
  ];
  
  const hasFullAccess = user.is_superuser || 
    adminRoutes.some(route => hasAccessToRoute(user, route));
  
  return { hasDashboardAccess, hasFullAccess };
}

// --- Main Page Component ---
export default async function HRDashboard() {
  // Get current user
  const currentUser = await getUser();
  
  // Check if user is authenticated
  if (!currentUser) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <p className="text-lg text-muted-foreground">Please log in to access this page.</p>
      </div>
    );
  }
  
  // Determine user's access level
  const { hasDashboardAccess, hasFullAccess } = determineAccessLevel(currentUser);
  
  // Fetch data only if user has access
const [stats, monthlyHours, recentAttendance] = hasDashboardAccess ? 
    await Promise.all([
      getDashboardStats(currentUser),
      getMonthlyHoursData(currentUser),
      getRecentAttendanceData(currentUser),
    ]) : [defaultStats, [], []];

  // UPDATED: statCards with new field names
  const statCards = [
    { title: "Total Employees", value: stats.total_employees, icon: Users },
    { title: "Present Today", value: stats.present_on_end_date, icon: UserCheck }, // UPDATED
    { title: "Absent Today", value: stats.absent_on_end_date, icon: UserX }, // UPDATED
    { title: "Late Today", value: stats.late_on_end_date, icon: Clock }, // UPDATED
    // Additional cards for full access users - UPDATED FIELD NAMES
    ...(hasFullAccess ? [
      { title: "Monthly Hours", value: `${stats.total_hours_in_range.toFixed(1)}h`, icon: Clock }, // UPDATED
      { title: "Overtime Hours", value: `${stats.overtime_hours_in_range.toFixed(1)}h`, icon: Clock }, // UPDATED
    ] : []),
  ];

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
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
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-4 pt-0 overflow-y-auto">
          {hasDashboardAccess ? (
            <>
              {/* --- Row 1: Summary Cards --- */}
              <div className={`grid auto-rows-min gap-4 ${hasFullAccess ? 'md:grid-cols-2 lg:grid-cols-6' : 'md:grid-cols-2 lg:grid-cols-4'}`}>
                {statCards.map(card => (
                  <div key={card.title} className="bg-muted/50 rounded-xl p-4 flex flex-col justify-between">
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-semibold text-muted-foreground">{card.title}</h3>
                      <card.icon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="text-3xl font-bold">{card.value}</p>
                  </div>
                ))}
              </div>
              
              {/* --- Row 2: Charts & Lists (only for full access) --- */}
              {hasFullAccess ? (
                <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
                  <div className="lg:col-span-4 bg-muted/50 rounded-xl p-4">
                    <h2 className="font-semibold text-lg mb-4">Monthly Hours Overview</h2>
                    {monthlyHours.length > 0 ? (
                      <MonthlyHoursChart data={monthlyHours} />
                    ) : (
                      <div className="flex h-[350px] items-center justify-center text-muted-foreground">
                        No monthly data available
                      </div>
                    )}
                  </div>
                  <div className="lg:col-span-3 bg-muted/50 rounded-xl p-4">
                    <h2 className="font-semibold text-lg mb-4">Recent Activity</h2>
                    {recentAttendance.length > 0 ? (
                      <div className="space-y-2 max-h-[350px] overflow-y-auto pr-2">
                        {recentAttendance.map((person, index) => (
                          <div key={index} className="flex justify-between items-center p-3 bg-background rounded-lg">
                            <div>
                              <p className="font-medium text-sm">{person.employee_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {person.employee_emp_id} - {person.clock_in_time_display || "N/A"}
                              </p>
                            </div>
                            <span className={cn("px-2.5 py-1 rounded-full text-xs font-semibold", getStatusBadgeClass(person.attendance_status_display))}>
                              {person.attendance_status_display}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-[350px] text-muted-foreground">
                        No recent attendance records found
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-muted/50 rounded-xl p-4">
                  <h2 className="font-semibold text-lg mb-4">Your HR Overview</h2>
                  <p className="text-muted-foreground">
                    Welcome to the HR dashboard. You have access based on your assigned UI rules.
                  </p>
                </div>
              )}
              
              {/* --- Row 3: Quick Navigation --- */}
              <QuickNavigation user={currentUser} />
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-4">
              <div className="text-center">
                <p className="text-lg font-semibold text-muted-foreground mb-2">Access Denied</p>
                <p className="text-sm text-muted-foreground">
                  You do not have permission to access the HR Dashboard based on your UI rules.
                </p>
              </div>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}