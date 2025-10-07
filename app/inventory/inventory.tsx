"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { 
  FilePlus, 
  Barcode, 
  BriefcaseBusiness, 
  Warehouse, 
  PackageSearch, 
  ShoppingBasket, 
  PersonStanding, 
  BellElectric, 
  ClipboardPlus, 
  ChartCandlestick,
  Users,
  Tags,
  FolderTree,
  Package,
  PackageX,
  Truck,
  Receipt,
  RotateCcw,
  BarChart3,
  Settings
} from "lucide-react";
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
        name: "Supplier",
        icon: <Users className="mr-2 h-4 w-4" />, // Better for suppliers/people
        description: "View and manage suppliers",
        path: "/inventory/supplier",
    },
    {
        name: "Brands",
        icon: <Tags className="mr-2 h-4 w-4" />, // Better for brands/tags
        description: "View and manage product brand",
        path: "/inventory/brand",
    },
    {
        name: "Category",
        icon: <FolderTree className="mr-2 h-4 w-4" />, // Better for categories/hierarchy
        description: "View and manage product category",
        path: "/inventory/category",
    },
    {
        name: "Product Catalog's",
        icon: <ShoppingBasket className="mr-2 h-4 w-4" />,
        description: "View and manage product catalog",
        path: "/inventory/product-catalogs",
    },
    {
        name: "Product list",
        icon: <Package className="mr-2 h-4 w-4" />, // Better for product listings
        description: "View and manage product catalog",
        path: "/inventory/productlist",
    },
    {
        name: "Warehouse",
        icon: <Warehouse className="mr-2 h-4 w-4" />,
        description: "Manage your warehouses and locations",
        path: "/inventory/warehouse",
    },
    {
        name: "Stock",
        icon: <PackageSearch className="mr-2 h-4 w-4" />,
        description: "Check current inventory levels",
        path: "/inventory/stock",
    },
    {
        name: "Damage Products",
        icon: <PackageX className="mr-2 h-4 w-4" />, // Specifically for damaged goods
        description: "Manage damaged or unsellable products",
        path: "/inventory/damageProducts",
    },
    {
        name: "Create Purchase Order",
        icon: <FilePlus className="mr-2 h-4 w-4" />,
        description: "Generate new purchase orders",
        path: "/inventory/purchaseorder",
    },
    {
        name: "View Goods Receipt Note (GRN)",
        icon: <Truck className="mr-2 h-4 w-4" />, // Represents receiving goods
        description: "Goods Receipt Note (GRN) for received orders",
        path: "/inventory/grn",
    },
    {
        name: "View Purchase Challan",
        icon: <Receipt className="mr-2 h-4 w-4" />, // Better for receipts/challans
        description: "View challan for purchase orders",
        path: "/inventory/purchasechallan",
    },
    {
        name: "Return/Exchange",
        icon: <RotateCcw className="mr-2 h-4 w-4" />, // Represents returns/exchanges
        description: "Return Order or Exchange Order",
        path: "/inventory/returnorexchange",
    },
    {
        name: "Inventory Audit",
        icon: <ClipboardPlus className="mr-2 h-4 w-4" />,
        description: "View Inventory Audit",
        path: "/inventory/Inventory-Audit",
    },
    {
        name: "Inventory Adjustment",
        icon: <Settings className="mr-2 h-4 w-4" />, // Represents adjustments/settings
        description: "View and Update Inventory Adjustment",
        path: "/inventory/Inventory-Adjustment",
    },
    {
        name: "Reports",
        icon: <BarChart3 className="mr-2 h-4 w-4" />, // Better for reports/analytics
        description: "View and Inventory Reports",
        path: "/inventory/reports",
    },
];

interface InventoryProps {
    isLoading?: boolean;
}

const Inventory: React.FC<InventoryProps> = ({ isLoading = false }) => {
    const router = useRouter();

    const handleCardClick = (path: string) => {
        router.push(path);
    };

    return (
        <Card className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
            <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                    <Warehouse className="mr-2 h-6 w-6 text-muted-foreground" />
                    Inventory Dashboard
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

export default Inventory;