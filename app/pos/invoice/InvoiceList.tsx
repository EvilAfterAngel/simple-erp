// app/pos/invoice/InvoiceList.tsx

"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
// Remove useRouter as we no longer need it for printing
// import { useRouter } from "next/navigation"; 
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,DropdownMenuSeparator,DropdownMenuTrigger,} from "@/components/ui/dropdown-menu";
import { Toaster, toast } from "sonner";
import { Loader2, MoreHorizontal, Eye, FileText, Trash2 } from "lucide-react";
import InvoiceCreateForm from "./InvoiceCreateForm";
import PrintInvoice from "./PrintInvoice"; // <-- 1. Import the PrintInvoice component
import { getInvoices, deleteInvoice } from "@/app/pos/invoice/actions/invoiceactions"
import { getProducts } from "@/app/inventory/products/actions/products";
import { getCustomers } from "@/app/pos/customers/actions/customersaction";
import { Invoice } from "./types/invoiceType";
import { Product } from "@/app/inventory/products/ProductTypes/ProductType";
import { Customer } from "@/app/pos/customers/types/customerTypes";
import { formatCurrency, formatDate } from "@/lib/utils/utils";


const getStatusColor = (status: Invoice["status"]) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800 border-green-200";
    case "pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "processing":
      return "bg-blue-100 text-blue-800 border-blue-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const InvoiceList: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [printingInvoiceId, setPrintingInvoiceId] = useState<number | null>(null); // <-- 2. Add state for the modal

  // const router = useRouter(); // No longer needed for printing

  const fetchListData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [invoiceResponse, customersResponse, productsResponse] = await Promise.all([
        getInvoices(),
        getCustomers(),
        getProducts(),
      ]);
      setInvoices(invoiceResponse.results || []);
      setCustomers(customersResponse.results || []);
      setProducts(productsResponse.results || []);

    } catch (error) {
      console.error("Failed to fetch initial data:", error);
      toast.error("An error occurred while fetching invoice data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListData();
  }, [fetchListData]);

  const handleDeleteInvoice = async (id: number) => {
    const toastId = toast.loading("Deleting invoice...");
    try {
      await deleteInvoice(id);
      toast.success("Invoice deleted successfully.", { id: toastId });
      fetchListData();
    } catch (error: any) {
      toast.error("Failed to delete invoice.", {
        id: toastId,
        description: error.message,
      });
    }
  };

  // 3. Update the handler to set state instead of navigating
  const handlePrintInvoice = (id: number) => {
    // router.push(`/pos/invoice/print/${id}`); // <-- This caused the redirect
    setPrintingInvoiceId(id); // <-- This will open the modal
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
      <Toaster richColors position="top-right" />
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Invoices</h1>
        <InvoiceCreateForm
          customers={customers}
          products={products}
          onInvoiceCreated={fetchListData}
        />
      </div>
      <Card className="bg-card text-card-foreground shadow-sm border rounded-lg overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-full">
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead className="font-semibold text-foreground py-3">Invoice #</TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Customer</TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Date</TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Status</TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Due Amount</TableHead>
                  <TableHead className="font-semibold text-foreground py-3 text-right">Total Value</TableHead>
                  <TableHead className="font-semibold text-foreground py-3 text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length > 0 ? (
                  invoices.map((invoice) => {
                    const dueAmount = parseFloat(invoice.due_amount);
                    const totalAmount = parseFloat(invoice.total_amount);
                    return (
                      <TableRow 
                        key={invoice.id} 
                        className="border-b hover:bg-muted/50 transition-colors"
                      >
                        <TableCell className="py-4 font-medium">
                          <Link
                            href={`/pos/invoice/${invoice.id}`}
                            className="hover:underline font-medium text-blue-600"
                          >
                            {invoice.invoice_number}
                          </Link>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="font-medium">{invoice.customer.customer_name}</div>
                          <div className="text-xs text-muted-foreground">{invoice.customer.phone_number1}</div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="text-muted-foreground">
                            {formatDate(invoice.invoice_date)}
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${getStatusColor(invoice.status)}`}>
                            {invoice.status}
                          </span>
                        </TableCell>
                        <TableCell 
                          className={`py-4 font-medium ${
                            dueAmount > 0 ? "text-red-500" : "text-green-600"
                          }`}
                        >
                          {formatCurrency(dueAmount)}
                        </TableCell>
                        <TableCell className="py-4 text-right font-medium">
                          {formatCurrency(totalAmount)}
                        </TableCell>
                        <TableCell className="py-4 text-center">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-muted rounded-full">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem asChild>
                                <Link href={`/pos/invoice/${invoice.id}`}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  <span>View Details</span>
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handlePrintInvoice(invoice.id)}>
                                <FileText className="mr-2 h-4 w-4" />
                                <span>Print Invoice</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDeleteInvoice(invoice.id)}
                                disabled={invoice.status === "completed"}
                                className="text-red-600 focus:text-red-600"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete Invoice</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      No invoices found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      {/* 4. Conditionally render the modal */}
      {printingInvoiceId && (
        <PrintInvoice
          params={{ invoiceId: String(printingInvoiceId) }}
          onClose={() => setPrintingInvoiceId(null)}
        />
      )}
    </div>
  );
};

export default InvoiceList;