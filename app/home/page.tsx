"use client";

import Image from "next/image";
import { useState, useEffect } from "react";
import { API_MEDIA_URL } from "@/config/defaults";
import { Skeleton } from "@/components/ui/skeleton";
import { Card,CardContent,CardDescription,CardHeader,CardTitle,} from "@/components/ui/card";
import { getActiveOrganization } from "../Settings/organization/actions/organization";

export default function Home() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchLogo = async () => {
      setIsLoading(true);
      try {
        const organization = await getActiveOrganization();
        if (organization?.logo) {
          setLogoUrl(`${API_MEDIA_URL}${organization.logo}`);
        } else {
          console.warn("Organization has no logo.");
        }
      } catch (error) {
        console.error("Failed to fetch organization logo:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLogo();
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground w-full">
      {/* Main Content Area */}
      <div className="py-4 px-2 sm:py-8 sm:px-6 lg:px-8 w-full">
        <div className="container mx-auto space-y-6">
          <Card className="w-full bg-card text-card-foreground shadow">
            <CardHeader className="text-center space-y-4">
              {isLoading ? (
                <Skeleton className="mx-auto h-16 w-32 sm:h-20 sm:w-40 rounded bg-muted" />
              ) : (
                <div className="relative h-20 w-40 sm:h-32 sm:w-64 mx-auto">
                  {logoUrl ? (
                    <Image
                      src={logoUrl}
                      alt="Organization Logo"
                      fill
                      style={{ objectFit: "contain" }}
                      className="object-contain dark:invert dark:brightness-0 dark:hue-rotate-180"
                      unoptimized
                    />
                  ) : (
                    <div className="text-gray-500 italic text-sm sm:text-base">
                      No Logo Available
                    </div>
                  )}
                </div>
              )}
              <CardTitle className="text-xl sm:text-3xl font-bold">
                Welcome to ERP
              </CardTitle>
              <CardDescription className="text-sm sm:text-lg text-muted-foreground">
                We Are a simple Enterprise Resource Planning System
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs sm:text-sm text-muted-foreground">
                This system is a comprehensive Enterprise Resource Planning
                (ERP) solution, specifically tailored for a business that deals
                with Point of Sale (POS) operations and Inventory Management.
                It's designed to manage the entire lifecycle of products, from
                procurement (buying from suppliers) to sales (selling to
                customers), alongside financial tracking and detailed reporting.
                What is this system about? (In Simple Words) Imagine a business
                that sells physical products, like a retail store or a wholesale
                distributor. This system acts as its digital brain, helping it
                manage everything: Selling Stuff: Handling customer purchases,
                creating receipts (invoices), managing returns, and keeping
                track of how much customers owe or have paid. Buying Stuff:
                Ordering products from suppliers, tracking when they arrive, and
                managing payments to those suppliers. Keeping Track of Stuff:
                Knowing exactly how many products are in stock, where they are
                (different warehouses/shops), if any are damaged, and when to
                reorder. Managing Money: Keeping tabs on cash expenses, customer
                payments, and supplier payments. Reporting: Generating detailed
                summaries and insights into sales, purchases, stock value, and
                overall financial health. How will it work? The system is built
                using Django (a Python web framework) and Django REST Framework
                (DRF), meaning it primarily works as an API (Application
                Programming Interface). This implies: Backend Logic: All the
                data storage, business rules, calculations, and integrations
                (like updating stock when a sale happens) are handled on the
                server side by this Django application. Frontend Interface: It
                expects a separate application (e.g., a web application built
                with React/Angular/Vue, or a mobile app) to interact with it.
                Users won't directly see Django pages; they'll use a
                user-friendly interface that sends and receives data from this
                API. User Authentication: Users (like sales staff, warehouse
                managers, administrators) will log in, and their actions will be
                tracked and permissions enforced. Automated Processes: Many
                operations, like generating invoice numbers, updating stock
                levels after a sale or receipt, or triggering reorders for low
                stock, happen automatically in the background. Audit Trail: It
                logs who did what and when, ensuring accountability and
                traceability for business operations. What functions does it
                have? (Key Modules & Features) The system is organized into
                several key functional areas: 1. Point of Sale (POS) & Sales
                Management: Shop Management: Create and manage multiple retail
                shops, each linked to a warehouse. Customer Management: Store
                customer details, track their overall balance (what they've
                purchased, paid, and still owe). Invoicing: Generate unique
                sales invoices for customer purchases, track their status
                (pending, processing, completed). Invoice Items: Detail
                individual products sold on an invoice, including quantities,
                prices, discounts, taxes, and their fulfillment status (from
                stock, pending transfer, pending backorder). Challans (Delivery
                Notes): Create delivery notes linked to invoices to track
                product delivery status. Customer Payments: Record payments
                received from customers against specific invoices. Returns &
                Exchanges: Handle customer returns (adding stock back, adjusting
                customer balance) and exchanges (swapping items, managing price
                differences). Quotations: Create and manage sales quotations for
                customers. Petty Cash: Track small cash expenses for individual
                shops, automatically deducting from a shop's petty cash account
                (managed in transactions.models). 2. Inventory Management:
                Warehouse Management: Define and manage product storage
                locations (warehouses). Product Catalog: Define products with
                unique SKUs, names, brands, categories, descriptions, images,
                and attributes. Product Pricing: Maintain historical buying
                (unit cost) and selling prices for each product. Stock Tracking:
                Keep real-time counts of products in each warehouse, including
                minimum quantities for reorder alerts and reorder quantities.
                Stock Transfers: Record movement of products between different
                warehouses. Damaged Products: Log damaged items, automatically
                reducing stock. Inventory Adjustments: Manually adjust stock
                levels for discrepancies (e.g., shrinkage, found stock, count
                corrections). Inventory Audit: Maintain a detailed audit trail
                of all stock movements (purchases, sales, damages, adjustments)
                for each product. 3. Procurement & Supplier Management: Supplier
                Management: Store supplier details and manage their financial
                balances (what's purchased, paid, due). Purchase Orders (PO):
                Create purchase orders to procure products from suppliers, with
                different statuses (draft, ordered, completed). Purchase Order
                Details: Track individual products and quantities ordered on a
                PO. Goods Receipt Notes (GRN): Record the physical receipt of
                goods against a purchase order. This is a critical step that
                updates actual stock levels and identifies discrepancies
                (damaged/missing items). Purchase Challans: Delivery notes for
                incoming goods from suppliers. Purchase Payments: Record
                payments made to suppliers against specific purchase orders.
                Purchase Returns & Exchanges: Manage returning items to
                suppliers and processing exchanges with them. 4. Financial
                Tracking & Reporting: Supplier & Customer Balances:
                Automatically update real-time financial balances for both
                suppliers and customers based on transactions. Automated
                Accounting Impacts: Sales, purchases, payments, returns, and
                exchanges all automatically update relevant financial figures on
                customer/supplier/petty cash accounts. Comprehensive Reporting:
                Generate various reports to provide insights: Inventory Reports:
                Current stock levels by product and warehouse. Sales Reports:
                Summarize sales revenue, returns, exchanges, and estimated
                profit for a given period. Purchase Reports: Summarize
                purchasing costs, payments, and dues for a given period.
                Supplier Reports: Detailed financial overview for each supplier.
                Warehouse Reports: Product movement and status within each
                warehouse. Financial Reports: High-level overview of sales
                revenue, purchase costs, and overall cash flow. Customer
                Reports: Sales and payment history per customer. Product
                Performance Reports: Analyze units sold, returned, and exchanged
                per product. Inventory Valuation Reports: Calculate the monetary
                value of current stock. Payment Reports: Summarize total
                customer payments received and total supplier payments made.
                What can be achieved? By implementing this system, a business
                can achieve: Improved Efficiency: Automate many manual tasks
                related to sales, purchasing, and inventory. Accurate Inventory
                Control: Reduce stockouts and overstocking, leading to better
                capital utilization and fewer lost sales. Enhanced Financial
                Visibility: Gain real-time insights into cash flow, customer
                dues, and supplier liabilities. Better Decision Making: Use
                comprehensive reports to identify popular products, understand
                sales trends, optimize purchasing, and manage warehouse
                operations more effectively. Reduced Errors & Losses: Minimize
                human errors in data entry and tracking, and quickly identify
                damaged or missing inventory. Streamlined Operations: Integrate
                sales, inventory, and procurement processes into a single,
                cohesive system. Accountability & Auditability: Every
                significant action is logged with the user who performed it,
                providing a clear audit trail. Scalability: The modular design
                allows the system to grow with the business, potentially
                handling multiple shops and warehouses seamlessly.
              </p>
            </CardContent>
          </Card>
          <Card className="w-full bg-card text-card-foreground shadow">
            <CardHeader>
              <CardTitle className="text-lg sm:text-2xl font-semibold">
                Dashboard Overview
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                This is where your primary application features and dashboard
                content will be displayed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Explore the navigation to get started.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-100 py-3 text-center text-xs sm:text-sm text-gray-500 w-full">
        <p>© {new Date().getFullYear()} LANIAKEA. All rights reserved.</p>
      </footer>
    </div>
  );
}
