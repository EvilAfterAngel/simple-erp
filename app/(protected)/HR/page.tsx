import type { Metadata } from 'next';
import HRDashboard from "./dashboard/page"; // Import the main dashboard component

export const metadata: Metadata = {
  title: 'HR Dashboard',
  description: 'HR Department Dashboard Overview',
};

export default function Page() {
  return (
    <HRDashboard />
  );
}