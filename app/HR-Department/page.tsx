'use client';
import { useState } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useRouter } from "next/navigation";

// Define the navigation items with their paths
const navigationItems = [
  { id: 1, name: "All Attendance", path: "HR-Department/AllAttendance" },
  { id: 2, name: "Attendance Devices", path: "HR-Department/AttendanceDevice" },
  { id: 3, name: "Branch Time Table", path: "HR-Department/Branch-time-table" },
  { id: 4, name: "Employee Schedule", path: "HR-Department/EmployeeSchedule" },
  { id: 5, name: "Attendance Summary", path: "HR-Department/Attendance-Summary" },
  { id: 6, name: "Holiday's", path: "HR-Department/Holidays" },
];

export default function Page() {
  const router = useRouter();
  const [activeItem, setActiveItem] = useState(1);

  const handleNavigation = (id: number, path: string) => {
    setActiveItem(id);
    router.push(path);
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <BreadCrumb />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          {/* Navigation Cards */}
          <div className="grid auto-rows-min gap-4 md:grid-cols-2 lg:grid-cols-4">
            {navigationItems.map((item) => (
              <div
                key={item.id}
                className={`p-6 rounded-xl cursor-pointer transition-all duration-300 ${
                  activeItem === item.id
                    ? "bg-muted/50 text-muted-foreground shadow-lg"
                    : "bg-muted/50 hover:bg-muted/80"
                }`}
                onClick={() => handleNavigation(item.id, item.path)}
              >
                <div className="flex flex-col items-center justify-center h-full">
                  <div className="text-3xl mb-3">
                    {item.id === 1 && <i className="fas fa-calendar-check"></i>}
                    {item.id === 2 && <i className="fas fa-tablet-alt"></i>}
                    {item.id === 3 && <i className="fas fa-clock"></i>}
                    {item.id === 4 && <i className="fas fa-user-clock"></i>}
                  </div>
                  <h3 className="text-lg font-semibold text-center">
                    {item.name}
                  </h3>
                  <p className="text-sm mt-2 text-center opacity-80">
                    {item.id === 1 && "View and manage all attendance records"}
                    {item.id === 2 && "Configure and monitor attendance devices"}
                    {item.id === 3 && "Manage branch schedules and timetables"}
                    {item.id === 4 && "Set up employee attendance schedules"}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Dashboard Content */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-6 rounded-xl shadow-sm">
              <h3 className="text-lg font-semibold mb-4">Recent Attendance</h3>
              <div className="space-y-3">
                {[
                  { name: "John Doe", time: "08:45 AM", status: "On Time" },
                  { name: "Jane Smith", time: "09:15 AM", status: "Late" },
                  { name: "Robert Johnson", time: "08:30 AM", status: "On Time" },
                  { name: "Sarah Williams", time: "08:50 AM", status: "On Time" },
                ].map((person, index) => (
                  <div key={index} className="flex justify-between items-center py-2 border-b">
                    <div>
                      <p className="font-medium">{person.name}</p>
                      <p className="text-sm text-muted-foreground">{person.time}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      person.status === "On Time" 
                        ? "bg-green-100 text-green-800" 
                        : "bg-yellow-100 text-yellow-800"
                    }`}>
                      {person.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-xl shadow-sm">
              <h3 className="text-lg font-semibold mb-4">Attendance Stats</h3>
              <div className="space-y-4">
                {[
                  { title: "Total Employees", value: "142", icon: "users", color: "text-blue-500" },
                  { title: "Present Today", value: "128", icon: "user-check", color: "text-green-500" },
                  { title: "Absent Today", value: "14", icon: "user-times", color: "text-red-500" },
                  { title: "Late Today", value: "9", icon: "clock", color: "text-yellow-500" },
                ].map((stat, index) => (
                  <div key={index} className="flex items-center">
                    <div className={`p-3 rounded-lg bg-muted/50 ${stat.color} mr-4`}>
                      <i className={`fas fa-${stat.icon}`}></i>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{stat.title}</p>
                      <p className="text-xl font-semibold">{stat.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-6 rounded-xl shadow-sm">
            <h3 className="text-lg font-semibold mb-4">Monthly Overview</h3>
            <div className="h-64 flex items-end gap-2 pt-8">
              {[65, 80, 75, 90, 60, 75, 80, 65, 70, 85, 90, 95].map((value, index) => (
                <div key={index} className="flex-1 flex flex-col items-center">
                  <div
                    className="w-full bg-blue-500 rounded-t transition-all duration-500 hover:bg-blue-600"
                    style={{ height: `${value}%` }}
                  ></div>
                  <span className="text-xs mt-2 text-muted-foreground">
                    {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][index]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}