import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Phone, MapPin, Home, Hash, Calendar, CreditCard, Banknote, ShoppingCart, HandCoins, Siren } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
// CORRECTED: Import the new function
import { getCustomer, getAllCustomerTransactions } from "../actions/customersaction";
import { Customer, Transaction } from "../types/customerTypes";
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { notFound } from 'next/navigation';
import CustomerDetailPageClient from "./CustomerDetailPageClient";
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Customer Detail Page',
  description: 'Customer In Details',
};

interface Props {
    params: {id: string}
}

const getTransactionDescription = (t: Transaction): string => {
  switch (t.transaction_type) {
    case 'purchased':
      return `Initial purchase on Invoice #${t.invoice}`;
    case 'payment':
      return `Payment received for Invoice #${t.invoice}`;
    case 'returned':
      return `Item returned from Invoice #${t.invoice}. Reason: ${t.return_reason || 'N/A'}`;
    case 'exchanged':
      return `Item exchange on Invoice #${t.invoice}`;
    default:
      return `Transaction on Invoice #${t.invoice}`;
  }
};

export default async function CustomerDetailPage({params: {id}}: Props) {
  let customer: Customer | null = null;
  let transactions: Transaction[] = [];

  try {
    const customerId = parseInt(id as string);
    // Fetch data concurrently using the new function
    [customer, transactions] = await Promise.all([
      getCustomer(customerId),
      // CORRECTED: Call the new action to get ALL transactions
      getAllCustomerTransactions(customerId)
    ]);

  } catch (error) {
    console.error("Failed to fetch customer details:", error);
    notFound();
  }

  if (!customer) {
    // getCustomer would throw an error handled by the catch block which calls notFound()
    // This is a fallback, but the catch block should handle it.
    notFound();
  }

  return (
    <CustomerDetailPageClient>
      <Toaster />
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <User className="h-8 w-8 text-muted-foreground" />
              Customer Details
            </h1>
            <p className="text-muted-foreground mt-1">
              Details for customer: <span className="font-semibold text-primary">{customer.title} {customer.customer_name}</span>
            </p>
          </div>
        </header>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <Card className="bg-card text-card-foreground">
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <User className="h-5 w-5" />
                          {customer.title} {customer.customer_name}
                        </CardTitle>
                        <CardDescription>
                          Customer ID: {customer.id}
                        </CardDescription>
                      </div>
                      <Badge variant={customer.is_active ? "default" : "outline"}>
                        {customer.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="grid gap-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h3 className="font-semibold flex items-center gap-2">
                          <Phone className="h-4 w-4" />
                          Contact Information
                        </h3>
                        <div className="space-y-2 text-sm">
                          <p><strong>Primary Phone:</strong> {customer.phone_number1}</p>
                          {customer.phone_number2 && (
                            <p><strong>Secondary Phone:</strong> {customer.phone_number2}</p>
                          )}
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="font-semibold flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          Address
                        </h3>
                        <div className="space-y-2 text-sm">
                          <p className="flex items-start gap-2">
                            <Home className="h-4 w-4 mt-0.5 flex-shrink-0" />
                            <span>{customer.address}</span>
                          </p>
                          {(customer.house_or_flat_no || customer.city || customer.post_code) && (
                            <p className="flex items-center gap-2 text-muted-foreground">
                              <Hash className="h-4 w-4" />
                              {customer.house_or_flat_no} {customer.city} {customer.post_code}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-card text-card-foreground">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      Account Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p><strong>Created:</strong> {formatDate(customer.customer_created_at)}</p>
                        <p><strong>Last Updated:</strong> {formatDate(customer.customer_updated_at)}</p>
                      </div>
                      <div>
                        <p><strong>Created By:</strong> {customer.created_by_email}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              <div className="lg:col-span-1 space-y-6">
                <Card className="bg-card text-card-foreground">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      Financial Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Banknote className="h-4 w-4" />
                        Balance
                      </div>
                      <span className="font-semibold">{formatCurrency(customer.customer_balance)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <ShoppingCart className="h-4 w-4" />
                        Purchased
                      </div>
                      <span className="font-semibold">{formatCurrency(customer.total_purchased)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <HandCoins className="h-4 w-4" />
                        Paid
                      </div>
                      <span className="font-semibold">{formatCurrency(customer.total_paid)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Siren className="h-4 w-4" />
                        Due
                      </div>
                      <span className="font-semibold">{formatCurrency(customer.total_due)}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="transactions">
            <Card>
              <CardHeader>
                <CardTitle>Transaction History</CardTitle>
                <CardDescription>
                  {transactions.length} transactions found
                </CardDescription>
              </CardHeader>
              <CardContent>
                {transactions.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-right">Balance After</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                          {/* CORRECTED: Use payment_date from the model */}
                          <TableCell>{formatDate(transaction.payment_date)}</TableCell>
                          <TableCell>
                            {/* CORRECTED: Use transaction_type from the model */}
                            <Badge variant={transaction.transaction_type === 'payment' ? 'default' : 'secondary'}>
                              {transaction.transaction_type}
                            </Badge>
                          </TableCell>
                          <TableCell>{getTransactionDescription(transaction)}</TableCell>
                          {/* CORRECTED: Use amount_paid from the model */}
                          <TableCell className="text-right">{formatCurrency(transaction.amount_paid)}</TableCell>
                           {/* CORRECTED: Use amount_due from the model */}
                          <TableCell className="text-right">{formatCurrency(transaction.amount_due)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Banknote className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No transactions found for this customer</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
    </CustomerDetailPageClient>
  );
}