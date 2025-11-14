// app/HR-Department/Attendance-Summary/[id]/page.tsx

import { getEmployeeAttendanceLog } from '../actions/employee-summariesActions';
import { AttendanceLogClient } from './AttendanceLogClient';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';

interface PageProps {
  params: { id: string };
  searchParams: {
    start_date?: string;
    end_date?: string;
  };
}

export default async function EmployeeAttendanceDetailPage({ params, searchParams }: PageProps) {
  try {
    const data = await getEmployeeAttendanceLog(
      params.id,
      searchParams.start_date,
      searchParams.end_date
    );

    return (
      <div className="container mx-auto py-8">
         <Breadcrumb className="mb-4">
            <BreadcrumbList>
                <BreadcrumbItem>
                    <BreadcrumbLink href="/HR-Department/Attendance-Summary">Employee Summaries</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                    <BreadcrumbPage>{data.employee_details.full_name || 'Employee Detail'}</BreadcrumbPage>
                </BreadcrumbItem>
            </BreadcrumbList>
        </Breadcrumb>
        <AttendanceLogClient initialData={data} />
      </div>
    );
  } catch (error) {
    return (
      <div className="container mx-auto py-8 text-center text-destructive">
        <h1 className="text-2xl font-bold">Failed to load data</h1>
        <p>Could not retrieve attendance log for employee ID {params.id}. Please try again later.</p>
      </div>
    );
  }
}