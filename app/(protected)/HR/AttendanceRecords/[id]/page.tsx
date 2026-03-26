//app\(protected)\HR\AttendanceRecords\[id]\page.tsx
import { getAttendanceRecordById } from '@/app/(protected)/HR/actions/HRactions';
import { notFound } from "next/navigation";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import AttendanceRecordsDetail from "./attendance-records-detail";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams?: {
    [key: string]: string | string[] | undefined;
  };
}

export default async function AttendanceRecordPage({ params }: PageProps) {
  const { id } = await params;
  const recordId = parseInt(id);

  if (isNaN(recordId)) {
    notFound();
  }

  try {
    const record = await getAttendanceRecordById(recordId);
    
    if (!record) {
      notFound();
    }

    return (
      <div className="container mx-auto py-8">
        <Breadcrumb className="mb-4">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/attendance-records">Attendance Records</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              {/* Updated: Use empId instead of employee.name */}
              <BreadcrumbPage>{record.empId ? `Record for ${record.empId}` : `Record #${id}`}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <AttendanceRecordsDetail record={record} />
      </div>
    );
  } catch (error) {
    console.error("Error fetching attendance record:", error);
    
    return (
      <div className="container mx-auto py-8 text-center text-destructive">
        <h1 className="text-2xl font-bold">Failed to load data</h1>
        <p>Could not retrieve attendance record #{id}. Please try again later.</p>
      </div>
    );
  }
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  return {
    title: `Attendance Record #${id}`,
  };
}