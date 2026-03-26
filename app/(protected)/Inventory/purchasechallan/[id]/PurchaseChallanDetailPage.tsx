// app\(protected)\Inventory\purchasechallan\[id]\PurchaseChallanDetailPage.tsx

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Printer } from "lucide-react";

// Assuming these types are defined in your PCtype.ts
// For this example, I'll define a simplified PurchaseChallan type
// based on the JSON structure you provided.
export type PurchaseChallanStatus = "delivered" | "in_progress" | "returned" | "exchanged";

export interface ChallanItem {
  id: number;
  product_name: string;
  quantity: number;
}

export interface PurchaseChallan {
  id: number;
  order_number: string;
  warehouse_name: string;
  status: PurchaseChallanStatus;
  delivery_date: string;
  created_by_email: string;
  items: ChallanItem[];
}


// Import your new, self-contained PrintChallan component
import PrintChallan from "./PrintChallan";
import { formatDate } from "@/lib/utils/utils";

interface ChallanDetailClientPageProps {
  initialChallanData: PurchaseChallan;
}



const getStatusBadgeVariant = (status: PurchaseChallanStatus): "default" | "secondary" | "destructive" | "outline" | undefined => {
  switch (status) {
    case "delivered": return "default";
    case "in_progress": return "secondary";
    case "returned": return "destructive";
    case "exchanged": return "outline";
    default: return "secondary";
  }
};

// ---Main Client Component ---
const PurchaseChallanDetailPage: React.FC<ChallanDetailClientPageProps> = ({
  initialChallanData,
}) => {
  const [challan, setChallan] = useState(initialChallanData); // Use state to manage challan data
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
      <Card className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
        <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 space-y-0 pb-4">
          <CardTitle className="text-2xl font-bold flex items-center">
            Purchase Challan #{challan.order_number}
            <Badge
              variant={getStatusBadgeVariant(challan.status)}
              className="capitalize ml-4"
            >
              {challan.status.replace(/_/g, " ")}
            </Badge>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/Inventory/purchasechallan">
                <ChevronLeft className="h-4 w-4 mr-2" /> Back to List
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPrintPreview(true)}
            >
              <Printer className="h-4 w-4 mr-2" /> Print
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Challan Details */}
            <div>
              <p className="text-sm text-muted-foreground">Challan ID</p>
              <p className="font-semibold">{challan.id}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Order Number</p>
              <p className="font-semibold">{challan.order_number}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Warehouse</p>
              <p className="font-semibold">{challan.warehouse_name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Delivery Date</p>
              <p className="font-semibold">{formatDate(challan.delivery_date)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Created By</p>
              <p className="font-semibold">{challan.created_by_email}</p>
            </div>
            {/* You might want to add other top-level fields here if they exist in your full PurchaseChallan type */}
          </div>

          {/* Items Section */}
          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-4">Challan Items</h3>
            {challan.items && challan.items.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">ID</TableHead>
                    <TableHead>Product Name</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {challan.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.id}</TableCell>
                      <TableCell>{item.product_name}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-muted-foreground">No items associated with this challan.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Print Preview Portal */}
      {showPrintPreview && (
        <PrintChallan
          params={{ challanId: challan.id.toString() }}
          onClose={() => setShowPrintPreview(false)}
        />
      )}
    </div>
  );
};

export default PurchaseChallanDetailPage;