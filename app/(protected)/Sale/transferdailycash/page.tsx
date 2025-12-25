// app\(protected)\Sale\transferdailycash\page.tsx

import { getUser } from '@/lib/auth';
import BreadCrumb from '@/components/BreadCrumb';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { Separator } from '@/components/ui/separator';
import type { Metadata } from 'next';
import { getBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import { BranchCashTransferForm } from './BranchToCentralTransferForm';

export const metadata: Metadata = {
  title: 'Branch Cash Transfer',
  description: 'Create a Daily Branch Cash Transfer.',
};

export default async function BranchCashTransferPage() {
  const [branchData, userData] = await Promise.all([
    getBranches(),
    getUser()
  ]);

  const branches = branchData?.results || [];

  return (
    <SidebarProvider>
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
          <div className="mx-auto w-full max-w-4xl">
            <BranchCashTransferForm branches={branches} userData={userData} />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}