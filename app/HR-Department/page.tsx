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
import { HRDashboard } from "./HRDashboard";

// Navigation items can stay the same
const navigationItems = [
  { id: 1, name: "Attendance Records", path: "/HR-Department/AttendanceRecords", icon: "fas fa-calendar-check" },
  { id: 2, name: "Attendance Devices", path: "/HR-Department/AttendanceDevice", icon: "fas fa-tablet-alt" },
  { id: 3, name: "Branch Time Table", path: "/HR-Department/Branch-time-table", icon: "fas fa-clock" },
  { id: 4, name: "Employee Schedule", path: "/HR-Department/EmployeeSchedule", icon: "fas fa-user-clock" },
  { id: 5, name: "Attendance Records- for admin only", path: "HR-Department/AttendanceRecords" },
  { id: 6, name: "Attendance Summary", path: "HR-Department/Attendance-Summary" },
  { id: 7, name: "Holiday's", path: "HR-Department/Holidays" },
];

export default function HRDepartmentPage() {
  const router = useRouter();
  const [activeItem, setActiveItem] = useState(0);

  const handleNavigation = (id: number, path: string) => {
    setActiveItem(id);
    router.push(path);
  };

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
            <BreadCrumb />
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <div className="grid auto-rows-min gap-4 md:grid-cols-2 lg:grid-cols-4">
            {navigationItems.map((item) => (
              <div
                key={item.id}
                className={`p-6 rounded-xl cursor-pointer transition-all duration-300 bg-muted/50 hover:bg-muted/80`}
                onClick={() => handleNavigation(item.id, item.path)}
              >
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="text-3xl mb-3 text-primary">
                    <i className={item.icon}></i>
                  </div>
                  <h3 className="text-lg font-semibold">
                    {item.name}
                  </h3>
                </div>
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <HRDashboard />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}