// app\(protected)\Sale\dailyreports\dailysalereport\dailysalereport.tsx
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

import { getDailySalesReport } from "../actions/dailysalereportActions";
import { DailySalesReport } from "../types/dailysalereportsTypes";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { 
  Calendar, 
  Download,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate } from "@/lib/utils/utils";

export default function DailySalesReportPage() {
  const [report, setReport] = useState<DailySalesReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { user, can, loading } = useAuth();
  const canViewReport = can('view');
  
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  useEffect(() => {
    const fetchReport = async () => {
      if (!user?.branch?.id || !selectedDate) {
        return;
      }
      
      // Use the corrected permission check
      if (!canViewReport) {
        return;
      }

      setIsLoading(true);
      try {
        const reportData = await getDailySalesReport(user.branch.id, selectedDate);
        setReport(reportData);
      } catch (error: any) {
        console.error("Failed to fetch daily sales report:", error);
        setReport(null);
      } finally {
        setIsLoading(false);
      }
    };

    // No need for a timer if the check is inside the effect
    fetchReport();
  }, [selectedDate, user, canViewReport]); // Add canViewReport to dependencies

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };

  const handleDownloadReport = () => {
    toast.info("Download feature coming soon!");
  };

  const totals = useMemo(() => {
    if (!report) return null;
    const initialTotals = {
      cash: 0,
      card: 0,
      due: 0,
      totalCollection: 0,
      totalDue: 0,
      totalSales: report.summary.net_sales_revenue
    };
    return report.payments_received_today.reduce((acc, payment) => {
      const amount = payment.amount_received;
      const paymentType = payment.payment_type.toLowerCase();
      acc.totalCollection += amount;
      if (paymentType === 'cash') acc.cash += amount;
      else if (paymentType === 'card' || paymentType === 'credit card') acc.card += amount;
      else if (paymentType === 'due') acc.due += amount;
      return acc;
    }, initialTotals);
  }, [report]);

  const consolidatedPayments = useMemo(() => {
    if (!report) return [];
    const grouped: Record<string, any> = {};
    report.payments_received_today.forEach(payment => {
      if (!grouped[payment.invoice_number]) {
        grouped[payment.invoice_number] = { ...payment };
      } else {
        grouped[payment.invoice_number].amount_received += payment.amount_received;
      }
    });
    return Object.values(grouped);
  }, [report]);

  const getSalesStatus = (payment: any): string => {
    return payment.payment_type.toLowerCase() === 'due' ? 'New Sales' : 'Paid';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Use the corrected permission check
  if (!canViewReport) {
    return (
      <div className="w-full max-w-7xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8">
          <div className="flex flex-col items-center gap-4">
            <AlertCircle className="h-12 w-12" />
            <h1 className="text-2xl font-bold">Access Denied</h1>
            <p>You do not have permission to view daily sales reports.</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 font-sans">
      <Toaster />
      
      <div className="max-w-full mx-auto mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Daily Sales Report</h1>
            <p className="text-muted-foreground mt-2">
              {user?.branch?.name 
                ? `Viewing reports for: ${user.branch.name}`
                : "View daily sales information"
              }
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleDownloadReport} variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </div>
      </div>

      <Card className="max-w-full mx-auto mb-8">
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
            {isLoading && (
              <div className="flex items-center">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                <span className="text-sm text-muted-foreground">Loading report...</span>
              </div>
            )}
          </div>
        </div>
      </Card>

      {!user?.branch?.id ? (
        <Card className="max-w-full mx-auto text-center py-12">
          <AlertCircle className="h-16 w-16 mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Branch Assigned</h3>
          <p className="text-muted-foreground">Your account is not assigned to any branch.</p>
        </Card>
      ) : isLoading ? (
        <Card className="max-w-full mx-auto text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading daily sales report...</p>
        </Card>
      ) : !report ? (
        <Card className="max-w-full mx-auto text-center py-12">
          <AlertCircle className="h-16 w-16 mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Report Available</h3>
          <p className="text-muted-foreground">No sales report found for {formatDate(selectedDate)}.</p>
        </Card>
      ) : (
        <div className="max-w-full mx-auto bg-card rounded-lg shadow-lg overflow-hidden border">
          <header className="px-6 py-6 border-b">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
              <div>
                <h1 className="text-3xl font-bold mb-2">Daily Sales and Collection Report</h1>
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-sm text-muted-foreground">
                    Date: <span className="font-semibold ml-1">{formatDate(report.report_date)}</span>
                  </p>
                  <span className="px-4 py-2 rounded-lg text-sm font-medium bg-primary text-primary-foreground">
                    Branch: {report.branch}
                  </span>
                </div>
              </div>
              <div className="mt-4 sm:mt-0 flex flex-col sm:items-end">
                <p className="text-2xl font-bold">
                  {formatCurrency(report.summary.net_sales_revenue)}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Total Net Sales
                </p>
              </div>
            </div>
          </header>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 p-6 bg-muted border-b">
            <div className="bg-card p-4 rounded-lg border">
              <div className="flex items-center">
                <div className="mr-3 p-2 rounded-lg border"><div className="w-6 h-6 rounded-full bg-primary"></div></div>
                <div>
                  <p className="text-sm text-muted-foreground">Cash Sales</p>
                  <p className="text-xl font-bold">{formatCurrency(report.summary.total_cash_sale)}</p>
                </div>
              </div>
            </div>
            <div className="bg-card p-4 rounded-lg border">
              <div className="flex items-center">
                <div className="mr-3 p-2 rounded-lg border"><div className="w-6 h-6 rounded-full bg-primary"></div></div>
                <div>
                  <p className="text-sm text-muted-foreground">Card Sales</p>
                  <p className="text-xl font-bold">{formatCurrency(report.summary.total_other_payment_sale)}</p>
                </div>
              </div>
            </div>
            <div className="bg-card p-4 rounded-lg border">
              <div className="flex items-center">
                <div className="mr-3 p-2 rounded-lg border"><div className="w-6 h-6 rounded-full bg-primary"></div></div>
                <div>
                  <p className="text-sm text-muted-foreground">Gross Sales</p>
                  <p className="text-xl font-bold">{formatCurrency(report.summary.gross_sales_payments)}</p>
                </div>
              </div>
            </div>
            <div className="bg-card p-4 rounded-lg border">
              <div className="flex items-center">
                <div className="mr-3 p-2 rounded-lg border"><div className="w-6 h-6 rounded-full bg-primary"></div></div>
                <div>
                  <p className="text-sm text-muted-foreground">Net Sales</p>
                  <p className="text-xl font-bold">{formatCurrency(report.summary.net_sales_revenue)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-full inline-block align-middle">
              <table className="min-w-full border-collapse border">
                <thead className="bg-primary text-primary-foreground">
                  <tr>
                    <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider border">SL</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider border">Customer Name</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider border">Contact No</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider border">Sales Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider border">Invoice No</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider border">Cash</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider border">Card/Bank</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider border">Due Amount</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider border">Payment Type</th>
                    <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider border">Delivery Status</th>
                  </tr>
                </thead>
                
                <tbody className="bg-card">
                  {consolidatedPayments.map((payment, index) => (
                    <tr key={index} className="hover:bg-muted">
                      <td className="px-4 py-4 whitespace-nowrap text-center border"><div className="text-sm font-medium bg-muted rounded-full w-8 h-8 flex items-center justify-center mx-auto border">{index + 1}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap border"><div className="text-sm font-semibold">{payment.customer_name}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap border"><div className="text-sm font-medium">{payment.customer_phone}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap border"><span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border ${getSalesStatus(payment) === 'Paid' ? 'bg-success/10 text-success-foreground' : 'bg-primary/10 text-primary-foreground'}`}>{getSalesStatus(payment)}</span></td>
                      <td className="px-6 py-4 whitespace-nowrap border"><div className="text-sm font-bold bg-muted px-3 py-1.5 rounded border">{payment.invoice_number}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap text-right border"><div className={`text-sm font-bold ${payment.payment_type.toLowerCase() === 'cash' ? '' : 'text-muted-foreground'}`}>{payment.payment_type.toLowerCase() === 'cash' ? formatCurrency(payment.amount_received) : '—'}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap text-right border"><div className={`text-sm font-bold ${payment.payment_type.toLowerCase() === 'card' || payment.payment_type.toLowerCase() === 'credit card' ? '' : 'text-muted-foreground'}`}>{payment.payment_type.toLowerCase() === 'card' || payment.payment_type.toLowerCase() === 'credit card' ? formatCurrency(payment.amount_received) : '—'}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap text-right border"><div className={`text-sm font-bold ${payment.payment_type.toLowerCase() === 'due' ? 'text-destructive' : 'text-muted-foreground'}`}>{payment.payment_type.toLowerCase() === 'due' ? formatCurrency(payment.amount_received) : formatCurrency(0)}</div></td>
                      <td className="px-6 py-4 whitespace-nowrap border"><span className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border bg-muted">{payment.payment_type}</span></td>
                      <td className="px-6 py-4 whitespace-nowrap text-center border"><span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border ${payment.delivery_status === 'Delivered' ? 'bg-success/10 text-success-foreground' : 'bg-warning/10 text-warning-foreground'}`}>{payment.delivery_status}</span></td>
                    </tr>
                  ))}
                </tbody>
                
                {totals && (
                  <tfoot className="bg-muted">
                    <tr className="font-bold">
                      <td colSpan={5} className="px-6 py-5 text-right text-lg border">Total =</td>
                      <td className="px-6 py-5 text-right text-lg border"><div>{formatCurrency(totals.cash)}</div></td>
                      <td className="px-6 py-5 text-right text-lg border"><div>{formatCurrency(totals.card)}</div></td>
                      <td className="px-6 py-5 text-right text-lg border"><div className="text-destructive">{formatCurrency(totals.due)}</div></td>
                      <td colSpan={2} className="px-6 py-5 text-left text-lg border">
                        <div className="flex items-center">
                          <span className="mr-3">Total Collection:</span>
                          <span className="text-xl">{formatCurrency(totals.totalCollection)}</span>
                        </div>
                      </td>
                    </tr>
                    <tr className="bg-primary text-primary-foreground font-semibold">
                      <td colSpan={9} className="px-6 py-4 text-right text-lg border">Grand Total Sales:</td>
                      <td className="px-6 py-4 text-center text-lg font-bold border">{formatCurrency(totals.totalSales)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}