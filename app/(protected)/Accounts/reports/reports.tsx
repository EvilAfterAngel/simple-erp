// app/(protected)/Accounts/reports/page.tsx
'use client';

import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, DollarSign, Package, Users, Truck, Wallet, FileText, Landmark, Store, LineChart } from 'lucide-react';

interface ReportCategory {
    id: number;
    name: string;
    description: string;
    path: string;
    icon: React.ElementType; // To render different icons for each category
}

const reportCategories: ReportCategory[] = [
    {
        id: 1,
        name: 'Inventory Reports',
        description: 'Detailed reports on product stock levels, movements, and status.',
        path: '/Accounts/reports/inventory',
        icon: Package,
    },
    {
        id: 2,
        name: 'Sale Reports',
        description: 'Comprehensive analysis of sales performance, revenue, and returns.',
        path: '/Accounts/reports/sales',
        icon: TrendingUp,
    },
    {
        id: 3,
        name: 'Stock Reports',
        description: 'Current stock quantities and historical stock movements.',
        path: '/Accounts/reports/stock',
        icon: Store,
    },
    {
        id: 4,
        name: 'Purchase Reports',
        description: 'Insights into procurement activities, costs, and supplier performance.',
        path: '/Accounts/reports/purchase',
        icon: Truck,
    },
    {
        id: 5,
        name: 'Supplier Reports',
        description: 'Information about supplier transactions, payments, and balances.',
        path: '/Accounts/reports/supplier',
        icon: Users,
    },
    {
        id: 6,
        name: 'Warehouse Reports',
        description: 'Overview of warehouse operations, stock distribution, and efficiency.',
        path: '/Accounts/reports/warehouse',
        icon: Landmark,
    },
    {
        id: 7,
        name: 'Financial Reports',
        description: 'Key financial metrics including revenue, costs, and profit.',
        path: '/Accounts/reports/financial',
        icon: DollarSign,
    },
    {
        id: 8,
        name: 'Customer Reports',
        description: 'Analysis of customer purchasing behavior and account activity.',
        path: '/Accounts/reports/customers',
        icon: Users,
    },
    {
        id: 9,
        name: 'Product Performance Reports',
        description: 'Insights into individual product sales, returns, and profitability.',
        path: '/Accounts/reports/product-performance',
        icon: LineChart,
    },
    {
        id: 10,
        name: 'Inventory Valuation Reports',
        description: 'Valuation of current inventory based on cost and quantity.',
        path: '/Accounts/reports/inventory-valuation',
        icon: Wallet,
    },
    {
        id: 11,
        name: 'Payment Reports',
        description: 'Records and summaries of all incoming and outgoing payments.',
        path: '/Accounts/reports/payment',
        icon: Wallet,
    },
    {
        id: 12,
        name: 'Transaction Reports',
        description: 'Detailed reports on all business transactions within a period.',
        path: '/Accounts/reports/transactions',
        icon: FileText,
    },
];

export default function ReportCategorySelectorPage() {
    const router = useRouter();

    const handleSelectCategory = (categoryPath: string) => {
        router.push(categoryPath);
    };

    return (
        <div className="container mx-auto py-6">
            <Card className="max-w-6xl mx-auto"> {/* Increased max-w for more horizontal space */}
                <CardHeader>
                    <CardTitle>Reports Dashboard</CardTitle>
                    <CardDescription>Select a report category to view detailed insights.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap justify-center gap-4"> {/* Changed to flex-wrap and justify-center with gap */}
                        {reportCategories.map(category => (
                            <div 
                                key={category.id} 
                                className="flex flex-col items-center justify-between p-4 border rounded-md w-full sm:w-[calc(50%-1rem)] lg:w-[calc(33.33%-1rem)]"
                                style={{ minHeight: '180px' }} // Ensures consistent height for all items
                            >
                                <div className="flex flex-col items-center text-center mb-auto"> {/* Centered icon and text, pushed to top */}
                                    <category.icon className="h-8 w-8 text-primary mb-2" /> {/* Larger icon */}
                                    <p className="font-semibold text-lg">{category.name}</p> {/* Larger title */}
                                    <p className="text-sm text-muted-foreground mt-1">{category.description}</p>
                                </div>
                                <Button onClick={() => handleSelectCategory(category.path)} className="w-full mt-4"> {/* Button at the bottom */}
                                    View Reports
                                </Button>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}