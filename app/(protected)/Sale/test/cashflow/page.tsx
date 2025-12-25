'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTheme } from 'next-themes';
import { TableCell, TableRow } from '@/components/ui/table';

// --- UPDATED TYPES TO MATCH THE DESIRED OUTPUT STRUCTURE ---

interface SourceDetail {
  name: string;
  total: number;
}

interface CollectionsSummary {
  daily_sales: number;
  sales_on_account: number;
  collection_from_sales: number;
  collection_from_ar: number;
  collection_from_others: number;
  total_collections: number;
}

interface SourceOfCollection {
  card: SourceDetail[];
  mfs: SourceDetail[];
  bank_deposit: SourceDetail[];
  cheque_in_hand: number;
  cash_in_hand: number;
}

interface DailyCash {
  previous_balance: number;
  received_amount: number;
  payment_to_central_cash: number;
  payment_to_customer: number;
  new_balance: number;
}

interface PettyCash {
  previous_balance: number;
  received_amount: number;
  expense_amount: number;
  new_balance: number;
}

interface PageData {
  branch_name: string;
  date: string;
  collections_summary: CollectionsSummary;
  source_of_collection: SourceOfCollection;
  daily_cash: DailyCash;
  petty_cash: PettyCash;
}

// --- DATA MIGRATED TO MATCH THE NEW STRUCTURE FOR 2025-12-09 ---
const data: PageData = {
  branch_name: "Main Branch",
  date: "2025-12-9",
  collections_summary: {
    daily_sales: 274.5,
    sales_on_account: 0.0,
    collection_from_sales: 1151.27,
    collection_from_ar: 0.0,
    collection_from_others: 0.0,
    total_collections: 1425.77
  },
  source_of_collection: {
    card: [
      {
        "name": "City Bank (Amex)",
        "total": 0.0
      },
      {
        "name": "DBBL (Nexus)",
        "total": 0.0
      },
      {
        "name": "BBL",
        "total": 871.77 // This matches the BRAC Bank entry from the original response
      },
      {
        "name": "Others",
        "total": 0.0
      }
    ],
    mfs: [
      {
        "name": "Bkash",
        "total": 0.0
      },
      {
        "name": "Nogod",
        "total": 0.0
      },
      {
        "name": "SSL",
        "total": 0.0
      }
    ],
    bank_deposit: [
      {
        "name": "BBL Bank",
        "total": 0.0
      },
      {
        "name": "DBBL Bank",
        "total": 0.0
      },
      {
        "name": "NRBC Bank",
        "total": 0.0
      },
      {
        "name": "Others(Swish, Global Bank A/C)",
        "total": 0.0
      }
    ],
    cheque_in_hand: 0.0,
    cash_in_hand: 274.5 // This likely corresponds to Daily Sales if no AR/Other cash was present
  },
  daily_cash: {
    previous_balance: 0.0,
    received_amount: 274.5, // This seems to ONLY contain the cash-in-hand amount from sales/income
    payment_to_central_cash: 0.0,
    payment_to_customer: 0.0,
    new_balance: 274.5
  },
  petty_cash: {
    previous_balance: 0.0,
    received_amount: 100.0,
    expense_amount: 10.0,
    new_balance: 90.0
  }
};

// Format currency
const formatCurrency = (amount: number) => {
  // If the amount is exactly 0, display " - " to mimic the paper format (or 0.00 if preferred for totals)
  if (amount === 0) return "-"; 
  
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

// Format currency for totals where "-" might look odd
const formatCurrencyTotal = (amount: number) => {
    if (amount === 0) return "0.00"; 
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
};


export default function CashflowPage() {
  const { theme } = useTheme();
  
  // Calculate totals based on the structured data for the table headers/totals
  const cardTotal = data.source_of_collection.card.reduce((sum, item) => sum + item.total, 0);
  const mfsTotal = data.source_of_collection.mfs.reduce((sum, item) => sum + item.total, 0);
  const bankDepositTotal = data.source_of_collection.bank_deposit.reduce((sum, item) => sum + item.total, 0);
  
  // Total of the source details section (should mirror total_collections if logic is perfect)
  const totalSourceDetail = cardTotal + mfsTotal + bankDepositTotal + data.source_of_collection.cheque_in_hand + data.source_of_collection.cash_in_hand;

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Daily Cashflow (SRBM)</h1>
            <div className="flex items-center gap-4 mt-2">
              <p className="text-muted-foreground">Branch: {data.branch_name}</p>
              <p className="text-muted-foreground">Date: {data.date}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="text-lg px-4 py-2">
              Total: {formatCurrencyTotal(data.collections_summary.total_collections)} Taka
            </Badge>
          </div>
        </div>

        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Collections Summary (Top Section) */}
          <Card className="col-span-1 lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-foreground">Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-foreground font-medium w-2/3">Details</th>
                      <th className="text-right py-3 px-4 text-foreground font-medium w-1/3">Taka</th>
                    </tr>
                  </thead>
                  <tbody>
                    <TableRow>
                      <TableCell className="py-2 px-4 text-foreground">Daily Sales:</TableCell>
                      <TableCell className="py-2 px-4 text-right text-foreground font-medium">{formatCurrency(data.collections_summary.daily_sales)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="py-2 px-4 text-foreground">Sales on account</TableCell>
                      <TableCell className="py-2 px-4 text-right text-foreground">{formatCurrency(data.collections_summary.sales_on_account)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="py-2 px-4 text-foreground">Collection from Sales</TableCell>
                      <TableCell className="py-2 px-4 text-right text-foreground">{formatCurrency(data.collections_summary.collection_from_sales)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="py-2 px-4 text-foreground">Collection from A/R:</TableCell>
                      <TableCell className="py-2 px-4 text-right text-foreground">{formatCurrency(data.collections_summary.collection_from_ar)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="py-2 px-4 text-foreground">Collection from Others</TableCell>
                      <TableCell className="py-2 px-4 text-right text-foreground">{formatCurrency(data.collections_summary.collection_from_others)}</TableCell>
                    </TableRow>
                    <TableRow className="bg-primary/10 hover:bg-primary/20 transition-colors">
                      <TableCell className="py-2 px-4 text-foreground font-bold">Total Collections will be:</TableCell>
                      <TableCell className="py-2 px-4 text-right text-foreground font-bold">{formatCurrencyTotal(data.collections_summary.total_collections)}</TableCell>
                    </TableRow>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Source of Collection Details (Card, MFS, Bank) */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Source of collection details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                
                {/* Card Section (Matches Paper Sheet Lines) */}
                <div>
                  <h3 className="font-semibold text-foreground mb-2 border-b border-border pb-1">Card:</h3>
                  <div className="space-y-1 mb-3">
                    {data.source_of_collection.card.map((item, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span className="text-foreground">{item.name}</span>
                        <span className="text-foreground">{formatCurrency(item.total)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center border-t border-border pt-1 mt-1">
                      <span className="text-foreground font-medium">Total:</span>
                      <span className="text-foreground font-bold">{formatCurrencyTotal(cardTotal)}</span>
                    </div>
                  </div>
                </div>

                {/* MFS Section (Matches Paper Sheet Lines) */}
                <div>
                  <h3 className="font-semibold text-foreground mb-2 border-b border-border pb-1">Mobile Finance:</h3>
                  <div className="space-y-1 mb-3">
                    {data.source_of_collection.mfs.map((item, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span className="text-foreground">{item.name}</span>
                        <span className="text-foreground">{formatCurrency(item.total)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center border-t border-border pt-1 mt-1">
                      <span className="text-foreground font-medium">Total:</span>
                      <span className="text-foreground font-bold">{formatCurrencyTotal(mfsTotal)}</span>
                    </div>
                  </div>
                </div>

                {/* Bank Deposit Section (Matches Paper Sheet Lines) */}
                <div>
                  <h3 className="font-semibold text-foreground mb-2 border-b border-border pb-1">Bank: (Deposited by Customer)</h3>
                  <div className="space-y-1 mb-3">
                    {data.source_of_collection.bank_deposit.map((item, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span className="text-foreground">{item.name}</span>
                        <span className="text-foreground">{formatCurrency(item.total)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center border-t border-border pt-1 mt-1">
                      <span className="text-foreground font-medium">Total:</span>
                      <span className="text-foreground font-bold">{formatCurrencyTotal(bankDepositTotal)}</span>
                    </div>
                  </div>
                </div>

                {/* Cash & Cheque Section (Bottom of Source Details) */}
                <div className="space-y-1 pt-3 border-t border-border">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground">Cheque in hand:</span>
                    <span className="text-foreground">{formatCurrency(data.source_of_collection.cheque_in_hand)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Cash in hand:</span>
                    <span className="text-foreground font-medium">{formatCurrency(data.source_of_collection.cash_in_hand)}</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-border pt-2 mt-1">
                    <span className="text-foreground font-bold">Total collection is:</span>
                    <span className="text-foreground font-bold">{formatCurrencyTotal(totalSourceDetail)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Daily Cash & Petty Cash */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-foreground">Daily Cash:</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground">Previous Balance</span>
                    <span className="text-foreground">{formatCurrency(data.daily_cash.previous_balance)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground">Received Amount</span>
                    <span className="text-foreground font-medium">{formatCurrency(data.daily_cash.received_amount)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground">Payment to Central Cash</span>
                    <span className="text-foreground">{data.daily_cash.payment_to_central_cash === 0 ? ' - ' : `(${formatCurrency(data.daily_cash.payment_to_central_cash)})`}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground">Payment to Customer</span>
                    <span className="text-foreground">{data.daily_cash.payment_to_customer === 0 ? ' - ' : `(${formatCurrency(data.daily_cash.payment_to_customer)})`}</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-border pt-2 mt-2">
                    <span className="text-foreground font-bold">New Balance:</span>
                    <span className="text-foreground font-bold">{formatCurrencyTotal(data.daily_cash.new_balance)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-foreground">Petty Cash: (SRBM)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground">Previous Balance</span>
                    <span className="text-foreground">{formatCurrency(data.petty_cash.previous_balance)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground">Received Amount</span>
                    <span className="text-foreground font-medium">{formatCurrency(data.petty_cash.received_amount)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-foreground">Expense Amount</span>
                    <span className="text-foreground">{data.petty_cash.expense_amount === 0 ? ' - ' : `(${formatCurrency(data.petty_cash.expense_amount)})`}</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-border pt-2 mt-2">
                    <span className="text-foreground font-bold">New Balance:</span>
                    <span className="text-foreground font-bold">{formatCurrencyTotal(data.petty_cash.new_balance)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-border">
          <p className="text-sm text-muted-foreground text-center">
            Generated on {new Date().toLocaleDateString()} • SRBM Cashflow System
          </p>
        </div>
      </div>
    </div>
  );
}