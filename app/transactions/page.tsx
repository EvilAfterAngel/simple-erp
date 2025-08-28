"use client";

import { AppSidebar } from "@/components/app-sidebar"
import BreadCrumb from "@/components/BreadCrumb";
import { Breadcrumb,BreadcrumbItem,BreadcrumbLink,BreadcrumbList,BreadcrumbPage,BreadcrumbSeparator,} from "@/components/ui/breadcrumb"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { SidebarInset,SidebarProvider,SidebarTrigger,} from "@/components/ui/sidebar"
import { useRouter } from 'next/navigation'; 

export default function Page() {
    const router = useRouter();
    const handleCardClick = (path: string) => {
      router.push(path);
    }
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
        <div className="min-h-screen p-8">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold mb-8">Transactions Dashboard</h1>
            <div className="container mx-auto max-w-5xl">  
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card 
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => handleCardClick('/transactions/bank')}
                >
                  <CardHeader>
                    <CardTitle>Bank Accounts</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">View and manage all bank account transactions</p>
                  </CardContent>
                </Card>
                <Card 
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => handleCardClick('/transactions/account-transfers')}
                >
                  <CardHeader>
                    <CardTitle>Account Transfers</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">Manage transfers between internal accounts</p>
                  </CardContent>
                </Card>
                <Card 
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => handleCardClick('/transactions/cc')}
                >
                  <CardHeader>
                    <CardTitle>Central Cash</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">Access central cash management functions</p>
                  </CardContent>
                </Card>
                <Card 
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => handleCardClick('/transactions/accountaudits')}
                >
                  <CardHeader>
                    <CardTitle>Account Audits</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">Access Account Audit Trail functions</p>
                  </CardContent>
                </Card>
                <Card 
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => handleCardClick('/transactions/payment-transaction')}
                >
                  <CardHeader>
                    <CardTitle>Payment Transaction</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">Access Payment Financial Transactions functions</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}