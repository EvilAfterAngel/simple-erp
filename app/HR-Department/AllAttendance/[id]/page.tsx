import { getAttendanceRecordById } from "../actions/AllAttendanceActions";
import { notFound } from "next/navigation";
import AttendanceDetail from "./AttendanceDetail";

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

    return <AttendanceDetail record={record} />;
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