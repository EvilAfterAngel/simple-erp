// app/transactions/accountaudits/page.tsx
import { Suspense } from 'react';
import { getAccountAudits } from './../accountaudits/actions/accountauditsactions';
import AccountAuditClient from './AccountAuditClient';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { History } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Account Audits',
  description: 'List Of All Account Audits',
};

// Loading skeleton component
function AuditTableSkeleton() {
  return (
    <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min p-4">
      <Card className="max-w-8xl mx-auto">
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl font-bold flex items-center gap-2">
            <History className="h-6 w-6" />
            <span>Account Audit Trail</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-lg border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    {[...Array(8)].map((_, i) => (
                      <th key={i} className="px-6 py-3 text-left">
                        <Skeleton className="h-4 w-24" />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...Array(10)].map((_, i) => (
                    <tr key={i} className="border-t">
                      {[...Array(8)].map((_, j) => (
                        <td key={j} className="px-6 py-4">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Server Component for data fetching - now async and awaiting searchParams
async function AuditDataFetcher({ 
  searchParams 
}: { 
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  // Await the searchParams before using them
  const resolvedParams = await searchParams;
  const currentPage = Number(resolvedParams?.page) || 1;
  const itemsPerPage = 10;

  // Create params for the API call
  const params = new URLSearchParams({
    page: currentPage.toString(),
    page_size: itemsPerPage.toString()
  });

  try {
    const response = await getAccountAudits(params);

    if (!response || !response.results || !Array.isArray(response.results)) {
      throw new Error("Invalid data format received from the server.");
    }

    const totalCount = response.count || 0;
    const totalPages = Math.ceil(totalCount / itemsPerPage);
    
    return (
      <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min p-4">
        <AccountAuditClient
          initialAudits={response.results}
          initialTotalCount={totalCount}
          initialTotalPages={totalPages}
          initialCurrentPage={currentPage}
          itemsPerPage={itemsPerPage}
        />
      </div>
    );
  } catch (error) {
    return (
      <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min p-4">
        <AccountAuditClient
          initialAudits={[]}
          initialTotalCount={0}
          initialTotalPages={1}
          initialCurrentPage={1}
          itemsPerPage={10}
          error={error instanceof Error ? error.message : 'Failed to fetch audit records'}
        />
      </div>
    );
  }
}

// Main page component - searchParams is now a Promise
export default async function Page({ 
  searchParams 
}: { 
  searchParams: Promise<{ [key: string]: string | undefined }> 
}) {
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
          <Suspense fallback={<AuditTableSkeleton />}>
            <AuditDataFetcher searchParams={searchParams} />
          </Suspense>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}