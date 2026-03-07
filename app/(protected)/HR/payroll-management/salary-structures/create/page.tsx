// FILE: app/(protected)/HR/payroll-management/salary-structures/create/page.tsx
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { CreateSalaryStructureForm } from "./CreateSalaryStructureForm";
import { getAllowances, getDeductions, getEmployeesWithoutStructure } from "../../actions/payroll-actions";

export default async function Page() {
  // Fetch data on the server to pass to the client component
  const [employeesResponse, allowances, deductions] = await Promise.all([
    getEmployeesWithoutStructure(), // Returns { results: [], count: 0, ... }
    getAllowances(), // Returns T.Allowance[] (array)
    getDeductions(), // Returns T.Deduction[] (array)
  ]);

  // Extract employees from the response object
  const employees = employeesResponse.results;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="relative flex h-16 shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <BreadCrumb/>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <div className="flex-1 rounded-xl bg-muted/50 p-6">
            <CreateSalaryStructureForm 
              employees={employees} 
              allowances={allowances} 
              deductions={deductions}
            />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}