"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LayoutDashboard, Repeat2, CreditCard, BookCopy, BarChart3, ArrowLeft } from "lucide-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Skeleton } from "@/components/ui/skeleton";
import { AppSidebar } from "@/components/app-sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { CustomCoinsIcon } from "@/components/icons/CustomCoinsIcon";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface NavItem {
  name: string;
  icon: React.ReactNode;
  description: string;
  path: string;
}

const navItems: NavItem[] = [
  {
    name: "Cash In Hand Report",
    icon: <CustomCoinsIcon className="mr-2 h-4 w-4" />,
    description: "Daily Report Of Cash In Hand",
    path: "/Accounts/daily-reports/cash-in-hand-report/",
  },
  {
    name: "Central Cash Report",
    icon: <CreditCard className="mr-2 h-4 w-4" />,
    description: "Central Cash Daily Report",
    path: "/Accounts/daily-reports/central-cash-ledger/",
  },
  {
    name: "Sales Report",
    icon: <BookCopy className="mr-2 h-4 w-4" />,
    description: "Daily Sales Report",
    path: "/Accounts/daily-reports/daily-sales-report/",
  },
  {
    name: "Financial Summary",
    icon: <Repeat2 className="mr-2 h-4 w-4" />,
    description: "Daily Financial Summary",
    path: "/Accounts/daily-reports/financial-summary/",
  },
  {
    name: "Transaction Log",
    icon: <BarChart3 className="mr-2 h-4 w-4" />,
    description: "Daily Transaction Log",
    path: "/Accounts/daily-reports/transaction-log/",
  },
];

interface TransactionsProps {
  isLoading?: boolean;
}

const Transactions: React.FC<TransactionsProps> = ({ isLoading = false }) => {
  const router = useRouter();

  const handleCardClick = (path: string) => {
    router.push(path);
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <BreadCrumb />
          </div>
        </header>
        <div className="min-h-screen p-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                    {/* NOTE: This implementation uses a static Link to navigate back to /Sale */}
                    <Link href="/daily-reports">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Link>
                </Button>
            </div>
            <Card className="w-full bg-background text-foreground">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <LayoutDashboard className="mr-2 h-6 w-6 text-muted-foreground" />
                  Daily Reports
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-2">
                  Monitor all Daily transactions and generate reports
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {isLoading ? (
                    Array.from({ length: 6 }).map((_, index) => (
                      <Card key={index} className="flex-1 bg-secondary">
                        <CardHeader className="pb-2">
                          <CardTitle>
                            <Skeleton className="h-6 w-32 bg-muted" />
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Skeleton className="h-4 w-48 bg-muted" />
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    navItems.map((item) => (
                      <HoverCard key={item.path}>
                        <HoverCardTrigger asChild>
                          <Card
                            className={cn(
                              "flex-1 cursor-pointer transition-shadow hover:shadow-lg border-2 border-transparent hover:border-primary/20 bg-card text-card-foreground",
                              "hover:bg-accent hover:text-accent-foreground"
                            )}
                            onClick={() => handleCardClick(item.path)}
                          >
                            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                              <CardTitle className="text-lg flex items-center">
                                {item.icon}
                                {item.name}
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <p className="text-sm text-muted-foreground">
                                {item.description}
                              </p>
                            </CardContent>
                          </Card>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-80 bg-popover text-popover-foreground border border-border">
                          <h4 className="text-sm font-semibold">{item.name}</h4>
                          <p className="text-sm text-muted-foreground">
                            {item.description}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            Click to manage {item.name.toLowerCase()}
                          </p>
                        </HoverCardContent>
                      </HoverCard>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default Transactions;