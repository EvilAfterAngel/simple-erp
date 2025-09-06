// app/attendance/page.tsx (Corrected Version)

import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"; // SidebarProvider is no longer needed here
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import type { Metadata } from 'next';
import { AttendanceDevice } from "./AttendanceDevice/AttendanceDevice";
import React from "react"; // Often good to have React for Fragments

export const metadata: Metadata = {
  title: 'Kiosk Device Setting',
  description: 'List Of All Kiosk Devices',
};


export default function Page() {
  // We no longer need the SidebarProvider wrapper here
  return (
    <React.Fragment> {/* Or you can use <>...</> */}
      <AppSidebar />
      <SidebarInset>
        <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <BreadCrumb/>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min">
            <AttendanceDevice/> {/* This will now work correctly! */}
          </div>
        </div>
      </SidebarInset>
    </React.Fragment>
  );
}