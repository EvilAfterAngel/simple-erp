import { getAttendanceRecordById } from "../actions/attendance-records-actions";
import { notFound } from "next/navigation";
import AttendanceRecordsDetail from "./attendance-records-detail";

interface PageProps {
  params: Promise<{ id: string }>;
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

    return <AttendanceRecordsDetail record={record} />;
  } catch (error) {
    console.error("Error fetching attendance record:", error);
    notFound();
  }
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  return {
    title: `Attendance Record #${id}`,
  };
}