
import type { Metadata } from 'next';
import Dashboard from "@/app/(protected)/Inventory/dashboard/page"

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Dashboard',
};


export default function Page() {
  return (
    <div className="flex flex-col min-h-screen w-full">
      <main className="flex-1 w-full flex flex-col items-center">
        <Dashboard />
      </main>
    </div>
  );
}