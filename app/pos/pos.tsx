"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { FilePlus, Barcode, BriefcaseBusiness, Warehouse, ShoppingBasket, PersonStanding } from "lucide-react";
import {
    HoverCard,
    HoverCardContent,
    HoverCardTrigger,
} from "@/components/ui/hover-card"
import { Skeleton } from "@/components/ui/skeleton";



interface NavItem {
    name: string;
    icon: React.ReactNode;
    description: string;
    path: string;
}

const navItems: NavItem[] = [
    {
        name: "Branch",
        icon: <PersonStanding className="mr-2 h-4 w-4" />,
        description: "View and manage shops",
        path: "/pos/branch",
    },
    {
        name: "Petty Cash",
        icon: <Barcode className="mr-2 h-4 w-4" />,
        description: "View and manage Petty Cash",
        path: "/pos/branchexpense",
    },
    {
        name: "Customers",
        icon: <BriefcaseBusiness className="mr-2 h-4 w-4" />,
        description: "View and manage Customers",
        path: "/pos/customers",
    },
    {
        name: "Invoice",
        icon: <FilePlus className="mr-2 h-4 w-4" />,
        description: "View and manage product catalog",
        path: "/pos/invoice",
    },
    {
        name: "Payment Recipts",
        icon: <FilePlus className="mr-2 h-4 w-4" />,
        description: "View and manage patment recipts",
        path: "/pos/receipts",
    },
    {
        name: "Challan",
        icon: <ShoppingBasket className="mr-2 h-4 w-4" />,
        description: "View challan for invoice orders",
        path: "/pos/challan",
    },
    {
        name: "SOCL",
        icon: <ShoppingBasket className="mr-2 h-4 w-4" />,
        description: "View return and exchange for SOCL",
        path: "/pos/SOCLexchange",
    },
];


interface InventoryProps {
    isLoading?: boolean;
}

const POS: React.FC<InventoryProps> = ({ isLoading = false }) => {
    const router = useRouter();

    const handleCardClick = (path: string) => {
        router.push(path);
    };


    return (
        <Card className="w-full max-w-6xl mx-auto mt-8 bg-background text-foreground">
            <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                    <Warehouse className="mr-2 h-6 w-6 text-muted-foreground" />
                    Point Of Sale
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {isLoading ? (
                        Array.from({ length: 9 }).map((_, index) => (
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
    );
};

export default POS;