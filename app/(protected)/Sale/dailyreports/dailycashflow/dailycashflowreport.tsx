// app\(protected)\Sale\dailyreports\dailycashflow\dailycashflowreport.tsx
'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTheme } from 'next-themes';
import { TableCell, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';

import { 
  DailyCashflowReport 
} from '../types/DailyCashflowTypes';
import { getDailyCashflowReport } from '../actions/dailycashflowActions';
import { formatCurrency } from '@/lib/utils/utils';
import { useAuth } from '@/context/AuthContext';

const formatCurrencyTotal = (amount: number) => {
  if (amount === 0) return "0.00"; 
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

export default function CashflowPage() {
  const { theme } = useTheme();
  
  // --- PERMISSIONS CORRECTION ---
  const { can, user, loading: authLoading } = useAuth();
  // Map report viewing to the 'view' permission defined in AuthContext
  const canViewReport = useMemo(() => can('view'), [can]);
  // --- END CORRECTION ---
  
  const [reportData, setReportData] = useState<DailyCashflowReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  const loadReport = useCallback(async () => {
    if (!user?.branch?.id || !selectedDate || authLoading) {
        setReportData(null);
        setError(null);
        return;
    }
    
    // Use the new permission check
    if (!canViewReport) {
        setError("You don't have permission to view cashflow reports.");
        setLoading(false);
        return;
    }

    setLoading(true);
    setError(null);
    try {
        const data = await getDailyCashflowReport(user.branch.id, selectedDate);
        setReportData(data); 
    } catch (err) {
        console.error(err);
        const errorMessage = err instanceof Error ? err.message : "Failed to load cashflow report.";
        setError(errorMessage);
        toast.error(errorMessage);
        setReportData(null);
    } finally {
        setLoading(false);
    }
  }, [selectedDate, user, canViewReport, authLoading]);

  useEffect(() => {
    // Debounce the report loading slightly, similar to original logic
    const timer = setTimeout(() => {
      loadReport();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadReport]);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  if (!canViewReport) {
    return (
      <div className="w-full max-w-7xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8">
          <div className="flex flex-col items-center gap-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
            <h1 className="text-2xl font-bold">Access Denied</h1>
            <p>You do not have permission to view daily cashflow reports.</p>
          </div>
        </Card>
      </div>
    );
  }

  const cardTotal = useMemo(() => 
    reportData?.source_of_collection.card.reduce((sum, item) => sum + item.total, 0) || 0
  , [reportData]);

  const mfsTotal = useMemo(() => 
    reportData?.source_of_collection.mfs.reduce((sum, item) => sum + item.total, 0) || 0
  , [reportData]);

  const bankDepositTotal = useMemo(() => 
    reportData?.source_of_collection.bank_deposit.reduce((sum, item) => sum + item.total, 0) || 0
  , [reportData]);

  const totalSourceDetail = useMemo(() => {
    if (!reportData) return 0;
    return cardTotal + mfsTotal + bankDepositTotal + 
           reportData.source_of_collection.cheque_in_hand + 
           reportData.source_of_collection.cash_in_hand;
  }, [reportData, cardTotal, mfsTotal, bankDepositTotal]);

  // --- The rest of the component remains the same ---
  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <Toaster />
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Daily Cashflow ({user?.branch?.name || 'No branch assigned'})</h1>
            <div className="flex items-center gap-4 mt-2">
              <p className="text-muted-foreground">
                Branch: {user?.branch?.name || 'No branch assigned'}
              </p>
              <p className="text-muted-foreground">
                Date: {new Date(selectedDate).toLocaleDateString('en-GB')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {reportData && (
              <Badge variant="outline" className="text-lg px-4 py-2">
                Total: {formatCurrencyTotal(reportData.collections_summary.total_collections)} Taka
              </Badge>
            )}
          </div>
        </div>

        {/* Date Filter */}
        <Card className="mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold mb-4">Select Date</h2>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="space-y-2 flex-1">
                <Label htmlFor="date">Report Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                  <Input
                    id="date"
                    type="date"
                    value={selectedDate}
                    onChange={handleDateChange}
                    className="pl-10"
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>
              {loading && (
                <div className="flex items-center">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">Loading report...</span>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* No Branch Assigned */}
        {!user?.branch?.id ? (
          <Card className="text-center py-12">
            <AlertCircle className="h-16 w-16 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Branch Assigned</h3>
            <p className="text-muted-foreground">Your account is not assigned to any branch.</p>
          </Card>
        ) : loading ? (
          <Card className="text-center py-12">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading daily cashflow report...</p>
          </Card>
        ) : error ? (
          <Card className="text-center py-12">
            <AlertCircle className="h-16 w-16 mx-auto mb-4 text-destructive" />
            <h3 className="text-xl font-semibold mb-2">Error Loading Report</h3>
            <p className="text-muted-foreground">{error}</p>
          </Card>
        ) : !reportData ? (
          <Card className="text-center py-12">
            <AlertCircle className="h-16 w-16 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Report Available</h3>
            <p className="text-muted-foreground">No cashflow report found for selected date.</p>
          </Card>
        ) : (
          /* Main Report Content */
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
                        <TableCell className="py-2 px-4 text-right text-foreground font-medium">{formatCurrency(reportData.collections_summary.daily_sales)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="py-2 px-4 text-foreground">Sales on account</TableCell>
                        <TableCell className="py-2 px-4 text-right text-foreground">{formatCurrency(reportData.collections_summary.sales_on_account)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="py-2 px-4 text-foreground">Collection from Sales</TableCell>
                        <TableCell className="py-2 px-4 text-right text-foreground">{formatCurrency(reportData.collections_summary.collection_from_sales)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="py-2 px-4 text-foreground">Collection from A/R:</TableCell>
                        <TableCell className="py-2 px-4 text-right text-foreground">{formatCurrency(reportData.collections_summary.collection_from_ar)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="py-2 px-4 text-foreground">Collection from Others</TableCell>
                        <TableCell className="py-2 px-4 text-right text-foreground">{formatCurrency(reportData.collections_summary.collection_from_others)}</TableCell>
                      </TableRow>
                      <TableRow className="bg-primary/10 hover:bg-primary/20 transition-colors">
                        <TableCell className="py-2 px-4 text-foreground font-bold">Total Collections will be:</TableCell>
                        <TableCell className="py-2 px-4 text-right text-foreground font-bold">{formatCurrencyTotal(reportData.collections_summary.total_collections)}</TableCell>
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
                  
                  {/* Card Section */}
                  <div>
                    <h3 className="font-semibold text-foreground mb-2 border-b border-border pb-1">Card:</h3>
                    <div className="space-y-1 mb-3">
                      {reportData.source_of_collection.card.map((item, index) => (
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

                  {/* MFS Section */}
                  <div>
                    <h3 className="font-semibold text-foreground mb-2 border-b border-border pb-1">Mobile Finance:</h3>
                    <div className="space-y-1 mb-3">
                      {reportData.source_of_collection.mfs.map((item, index) => (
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

                  {/* Bank Deposit Section */}
                  <div>
                    <h3 className="font-semibold text-foreground mb-2 border-b border-border pb-1">Bank: (Deposited by Customer)</h3>
                    <div className="space-y-1 mb-3">
                      {reportData.source_of_collection.bank_deposit.map((item, index) => (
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

                  {/* Cash & Cheque Section */}
                  <div className="space-y-1 pt-3 border-t border-border">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-foreground">Cheque in hand:</span>
                      <span className="text-foreground">{formatCurrency(reportData.source_of_collection.cheque_in_hand)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-foreground">Cash in hand:</span>
                      <span className="text-foreground font-medium">{formatCurrency(reportData.source_of_collection.cash_in_hand)}</span>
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
                      <span className="text-foreground">{formatCurrency(reportData.daily_cash.previous_balance)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-foreground">Received Amount</span>
                      <span className="text-foreground font-medium">{formatCurrency(reportData.daily_cash.received_amount)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-foreground">Payment to Central Cash</span>
                      <span className="text-foreground">{reportData.daily_cash.payment_to_central_cash === 0 ? ' - ' : `(${formatCurrency(reportData.daily_cash.payment_to_central_cash)})`}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-foreground">Payment to Customer</span>
                      <span className="text-foreground">{reportData.daily_cash.payment_to_customer === 0 ? ' - ' : `(${formatCurrency(reportData.daily_cash.payment_to_customer)})`}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-border pt-2 mt-2">
                      <span className="text-foreground font-bold">New Balance:</span>
                      <span className="text-foreground font-bold">{formatCurrencyTotal(reportData.daily_cash.new_balance)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-foreground">Petty Cash: {user?.branch?.name || 'N/A'}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-foreground">Previous Balance</span>
                      <span className="text-foreground">{formatCurrency(reportData.petty_cash.previous_balance)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-foreground">Received Amount</span>
                      <span className="text-foreground font-medium">{formatCurrency(reportData.petty_cash.received_amount)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-foreground">Expense Amount</span>
                      <span className="text-foreground">{reportData.petty_cash.expense_amount === 0 ? ' - ' : `(${formatCurrency(reportData.petty_cash.expense_amount)})`}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-border pt-2 mt-2">
                      <span className="text-foreground font-bold">New Balance:</span>
                      <span className="text-foreground font-bold">{formatCurrencyTotal(reportData.petty_cash.new_balance)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-border">
          <p className="text-sm text-muted-foreground text-center">
            Generated on {new Date().toLocaleDateString()} • Cashflow • Branch: {user?.branch?.name || 'N/A'}
          </p>
        </div>
      </div>
    </div>
  );
}