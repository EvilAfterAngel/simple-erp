'use client';

import { useState, useEffect } from 'react';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import {
  Users,
  Package,
  Boxes,
  Truck,
  BarChart3,
  ClipboardList,
  CreditCard,
  TrendingUp,
  ShoppingCart,
  Receipt,
  Warehouse,
  DollarSign,
  RefreshCw
} from 'lucide-react';
import CustomerReportPage from './customers/page';
import InventoryReportPage from './inventory/page';
import StockReportPage from './stock/page';
import SupplierReportPage from './suppliers/page';
import InventoryValuationReportPage from './valuation/page';
import InventoryAuditPage from './inventory-audits/page';
import ProductPerformanceReportPage from './product-performance/page';
import PurchaseReportPage from './purchase/page';
import SaleReportPage from './sales/page';
import WarehouseReportPage from './warehouse/page';
import PaymentReportPage from './payments/page';
import FinancialReportsPage from './financial/page';

type ReportType = 'customer' | 'inventory' | 'stock' | 'supplier' | 'valuation' | 'inventoryAudit' | 'payment' | 'productPerformance' | 'purchase' | 'sale' | 'warehouse' | 'financial';

function Page() {
    const [activePage, setActivePage] = useState<ReportType>('customer');

    useEffect(() => {
        let title = '';
        switch (activePage) {
            case 'customer':
                title = 'Customer Report';
                break;
            case 'inventory':
                title = 'Inventory Report';
                break;
            case 'stock':
                title = 'Stock Report';
                break;
            case 'supplier':
                title = 'Supplier Report';
                break;
            case 'valuation':
                title = 'Inventory Valuation Report';
                break;
            case 'inventoryAudit':
                title = 'Inventory Audit Report';
                break;
            case 'payment':
                title = 'Payment Report';
                break;
            case 'productPerformance':
                title = 'Product Performance Report';
                break;
            case 'purchase':
                title = 'Purchase Report';
                break;
            case 'sale':
                title = 'Sale Report';
                break;
            case 'warehouse':
                title = 'Warehouse Report';
                break;
            case 'financial':
                title = 'Financial Report';
                break;
            default:
                title = 'Reports';
        }
        document.title = title;
    }, [activePage]);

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
                <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
                    <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min">
                        <ReportSwitcher activePage={activePage} setActivePage={setActivePage} />
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}

export default Page;

interface ReportSwitcherProps {
    activePage: ReportType;
    setActivePage: (page: ReportType) => void;
}

function ReportSwitcher({ activePage, setActivePage }: ReportSwitcherProps) {
    let ReportComponent;
    switch (activePage) {
        case 'customer':
            ReportComponent = CustomerReportPage;
            break;
        case 'inventory':
            ReportComponent = InventoryReportPage;
            break;
        case 'stock':
            ReportComponent = StockReportPage;
            break;
        case 'supplier':
            ReportComponent = SupplierReportPage;
            break;
        case 'valuation':
            ReportComponent = InventoryValuationReportPage;
            break;
        case 'inventoryAudit':
            ReportComponent = InventoryAuditPage;
            break;
        case 'payment':
            ReportComponent = PaymentReportPage;
            break;
        case 'productPerformance':
            ReportComponent = ProductPerformanceReportPage;
            break;
        case 'purchase':
            ReportComponent = PurchaseReportPage;
            break;
        case 'sale':
            ReportComponent = SaleReportPage;
            break;
        case 'warehouse':
            ReportComponent = WarehouseReportPage;
            break;
        case 'financial':
            ReportComponent = FinancialReportsPage;
            break;
        default:
            ReportComponent = () => <div>Invalid Report Type</div>;
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
            <div className="w-full max-w-7xl mx-auto bg-background text-foreground">
                <div className="flex flex-wrap gap-2 mb-6">
                    <ReportButton
                        isActive={activePage === 'customer'}
                        onClick={() => setActivePage('customer')}
                        title="Customer"
                        icon={<Users className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'inventory'}
                        onClick={() => setActivePage('inventory')}
                        title="Inventory"
                        icon={<Package className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'stock'}
                        onClick={() => setActivePage('stock')}
                        title="Stock"
                        icon={<Boxes className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'supplier'}
                        onClick={() => setActivePage('supplier')}
                        title="Supplier"
                        icon={<Truck className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'valuation'}
                        onClick={() => setActivePage('valuation')}
                        title="Valuation"
                        icon={<BarChart3 className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'inventoryAudit'}
                        onClick={() => setActivePage('inventoryAudit')}
                        title="Audit"
                        icon={<ClipboardList className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'payment'}
                        onClick={() => setActivePage('payment')}
                        title="Payment"
                        icon={<CreditCard className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'productPerformance'}
                        onClick={() => setActivePage('productPerformance')}
                        title="Performance"
                        icon={<TrendingUp className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'purchase'}
                        onClick={() => setActivePage('purchase')}
                        title="Purchase"
                        icon={<ShoppingCart className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'sale'}
                        onClick={() => setActivePage('sale')}
                        title="Sale"
                        icon={<Receipt className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'warehouse'}
                        onClick={() => setActivePage('warehouse')}
                        title="Warehouse"
                        icon={<Warehouse className="h-4 w-4" />}
                    />
                    <ReportButton
                        isActive={activePage === 'financial'}
                        onClick={() => setActivePage('financial')}
                        title="Financial"
                        icon={<DollarSign className="h-4 w-4" />}
                    />
                </div>
            </div>
            <ReportComponent />
        </div>
    );
}

interface ReportButtonProps {
    isActive: boolean;
    onClick: () => void;
    title: string;
    icon: React.ReactNode;
}

function ReportButton({ isActive, onClick, title, icon }: ReportButtonProps) {
    return (
        <Button
            variant={isActive ? "default" : "outline"}
            onClick={onClick}
            className={`flex items-center space-x-2 rounded-full px-4 py-2 transition-all ${isActive ? 'shadow-md scale-105' : 'hover:scale-105'}`}
        >
            {icon}
            <span>{title}</span>
        </Button>
    );
}