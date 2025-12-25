// app/(protected)/HR/dashboard/page.tsx

import { Metadata } from 'next';
import { AppSidebar } from "@/components/app-sidebar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from '@/lib/utils';

// HR Specific Imports
// *** REMOVED `fetchCurrentUser` from here ***
import { getDashboardSummary, getMonthlySummary, getRecentAttendance } from "../actions/dashboardActions"; 
import { HRDashboardStats, MonthlyHoursData, RecentAttendanceRecord } from "../types/dashboardTypes"; 
import { Users, UserCheck, UserX, Clock } from 'lucide-react';
import { MonthlyHoursChart } from '../components/charts/monthly-hours-chart';

// *** NEW: Import getUser from lib/auth ***
import { getUser } from '@/lib/auth'; // Ensure this path is correct for your project


// --- Default Data for Error Handling ---
const defaultStats: HRDashboardStats = {
  total_employees: 0,
  present_today: 0,
  absent_today: 0,
  late_today: 0,
};

// --- Data Fetching Functions ---
async function getDashboardStats(): Promise<HRDashboardStats> {
  try {
    const stats = await getDashboardSummary();
    // Ensure all values are numbers
    return {
      total_employees: Number(stats.total_employees) || 0,
      present_today: Number(stats.present_today) || 0,
      absent_today: Number(stats.absent_today) || 0,
      late_today: Number(stats.late_today) || 0,
    };
  } catch (error) {
    console.error('Failed to fetch dashboard stats:', error);
    return defaultStats;
  }
}

async function getMonthlyHoursData(): Promise<MonthlyHoursData[]> {
  try {
    const data = await getMonthlySummary();
    // Ensure data format is correct for the chart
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

async function getRecentAttendanceData(): Promise<RecentAttendanceRecord[]> {
  try {
    return await getRecentAttendance();
  } catch (error) {
    console.error('Failed to fetch recent attendance:', error);
    return [];
  }
}

// *** REMOVED THIS function, as we're using getUser from lib/auth directly ***
// async function getCurrentUser(): Promise<UserData | null> {
//   try {
//     const user = await fetchCurrentUser();
//     return user;
//   } catch (error) {
//     console.error('Failed to fetch user data:', error);
//     return null;
//   }
// }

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

// QuickNavigation component logic adapted for potential restriction
const QuickNavigation = ({ isRestricted = false }: { isRestricted?: boolean }) => {
  const navigationItems = [
    { name: "Attendance Records", path: "/HR/AttendanceRecords"},
    { name: "Attendance Devices", path: "/HR/AttendanceDevice"},
    { name: "Branch Time Table", path: "/HR/Branch-time-table"},
    { name: "Employee Schedule", path: "/HR/EmployeeSchedule"},
    { name: "Attendance Summary", path: "/HR/Attendance-Summary"},
    { name: "Holidays", path: "/HR/Holidays" },
  ];
    
  return (
    <div className="bg-muted/50 rounded-xl p-4">
      <h3 className="font-semibold text-lg mb-3 text-muted-foreground">Quick Navigation</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {navigationItems.map(item => (
           <a key={item.name} href={item.path} className="flex items-center justify-center text-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium h-full">
              {item.name}
          </a>
        ))}
      </div>
    </div>
  );
};


// --- Main Page Component ---
export default async function HRDashboard() {
  // *** Updated Promise.all to use getUser() from lib/auth ***
  const [stats, monthlyHours, recentAttendance, currentUser] = await Promise.all([
    getDashboardStats(),
    getMonthlyHoursData(),
    getRecentAttendanceData(),
    getUser(), // Directly call getUser from lib/auth
  ]);

  const userGroups = currentUser?.groups?.map(group => group.name) ?? [];
  const userDepartmentName = currentUser?.department?.department_name;
  const isSuperuser = currentUser?.is_superuser ?? false;

  // New permission flags based on backend
  const isAdmin = isSuperuser || userGroups.includes('Admin');
  const isManager = isAdmin || userGroups.includes('Manager'); 
  
  const isHRDepartmentUser = userDepartmentName === "HR";

  const hasFullHRDashboardAccess = isAdmin || isManager; 
  const showRestrictedHRView = isHRDepartmentUser && !hasFullHRDashboardAccess;


  const statCards = [
    { title: "Total Employees", value: stats.total_employees, icon: Users },
    { title: "Present Today", value: stats.present_today, icon: UserCheck },
    { title: "Absent Today", value: stats.absent_today, icon: UserX },
    { title: "Late Today", value: stats.late_today, icon: Clock },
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
          {/* Conditional rendering for the main dashboard content */}
          {hasFullHRDashboardAccess ? (
            <>
              {/* --- Row 1: Summary Cards --- */}
              <div className="grid auto-rows-min gap-4 md:grid-cols-2 lg:grid-cols-4">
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
              
              {/* --- Row 2: Charts & Lists --- */}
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
              
              {/* --- Row 3: Quick Navigation (Full Version) --- */}
              <QuickNavigation isRestricted={false} />
            </>
          ) : showRestrictedHRView ? (
            <>
              {/* Restricted HR View: Only show Quick Navigation and perhaps some basic stats */}
              <div className="flex flex-col gap-4">
                 <h2 className="text-2xl font-bold text-center text-muted-foreground">HR Operations Overview</h2>
                 <div className="grid auto-rows-min gap-4 md:grid-cols-2 lg:grid-cols-3">
                   {/* Example: Basic stats that any HR user might need */}
                   <div className="bg-muted/50 rounded-xl p-4">
                     <h3 className="font-semibold text-muted-foreground">Total Employees</h3>
                     <p className="text-3xl font-bold">{stats.total_employees}</p>
                   </div>
                   <div className="bg-muted/50 rounded-xl p-4">
                     <h3 className="font-semibold text-muted-foreground">Present Today</h3>
                     <p className="text-3xl font-bold">{stats.present_today}</p>
                   </div>
                   <div className="bg-muted/50 rounded-xl p-4">
                     <h3 className="font-semibold text-muted-foreground">Absent Today</h3>
                     <p className="text-3xl font-bold">{stats.absent_today}</p>
                   </div>
                 </div>
              </div>
              <QuickNavigation isRestricted={true} />
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-4">
              <p className="text-lg text-muted-foreground">You do not have permission to view this page.</p>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}