// app/Accounts/reports/components/CashInHandReportPage.tsx

'use client';

import { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, Loader2, Printer, ArrowLeft } from 'lucide-react'; // Add ArrowLeft to imports
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getCashInHandReport } from '../actions/ReportActions';
import { CashInHandEntry } from '../types/ReportTypes';
import PrintCashInHandReport from './PrintCashInHandReport';
import { Organization } from '@/app/(protected)/Settings/organization/types/organization';
import { getActiveOrganization } from '@/app/(protected)/Settings/organization/actions/organization';
import { useAuth } from "@/context/AuthContext";
import { useRouter } from 'next/navigation'; // Add useRouter import
import Link from 'next/link'; // Add Link import


const formatNumber = (amount: number) => {
  return new Intl.NumberFormat('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export default function CashInHandReportPage() {
  const router = useRouter(); // Add router
  const { can, loading: authLoading } = useAuth();
  const [reportData, setReportData] = useState<CashInHandEntry[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const canView = can('view_report');
  const [companyDetails, setCompanyDetails] = useState<Organization | null>(null);
  const [isCompanyDetailsLoading, setIsCompanyDetailsLoading] = useState(true);

  useEffect(() => {
    const fetchDetails = async () => {
      setIsCompanyDetailsLoading(true);
      try {
        const details = await getActiveOrganization(); 
        setCompanyDetails(details);
      } catch (err) {
        console.error("Failed to fetch company details:", err);
      } finally {
        setIsCompanyDetailsLoading(false);
      }
    };
    fetchDetails();
  }, []);

  useEffect(() => {
    if (!selectedDate) {
      setReportData([]);
      setIsLoading(false);
      return;
    }
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const dateString = format(selectedDate, 'yyyy-MM-dd');
        const data = await getCashInHandReport(dateString);
        setReportData(data);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        setError(`Failed to load report: ${errorMessage}`);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [selectedDate]);

  const totals = useMemo(() => {
    return reportData.reduce((acc, entry) => ({
        opening: acc.opening + entry.opening_balance,
        received: acc.received + entry.received_amount,
        deposited: acc.deposited + entry.deposit_amount,
        closing: acc.closing + entry.closing_balance,
    }), { opening: 0, received: 0, deposited: 0, closing: 0 });
  }, [reportData]);
  
  const overallLoading = isLoading || isCompanyDetailsLoading;

  if (authLoading) return <div className="p-8 text-center">Loading permissions...</div>;
  if (!canView) return <div className="p-8 text-center text-red-500 font-bold">Access Denied: You do not have permission to view reports.</div>;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      {showPrintPreview && selectedDate && (
        <PrintCashInHandReport
          onClose={() => setShowPrintPreview(false)}
          reportData={reportData}
          companyDetails={companyDetails}
          selectedDate={selectedDate}
          totals={totals}
        />
      )}

      <div className="max-w-6xl mx-auto no-print">
        {/* Add Go Back button section */}
        <div className="flex items-center justify-between mb-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/Accounts/daily-reports">
              <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
            </Link>
          </Button>
        </div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold">Cash in Hand Report</h1>
            <p className="text-muted-foreground">
              Review cash balances across all branches for a specific day.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant={'outline'} className={cn('w-full md:w-[240px] justify-start text-left font-normal', !selectedDate && 'text-muted-foreground')}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, 'PPP') : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={selectedDate} onSelect={setSelectedDate} initialFocus />
              </PopoverContent>
            </Popover>
            <Button 
              onClick={() => setShowPrintPreview(true)}
              disabled={overallLoading || !!error || reportData.length === 0}
            >
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
          </div>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[200px]">Branch</TableHead>
                    <TableHead className="text-right">Opening Balance</TableHead>
                    <TableHead className="text-right">Received Amount</TableHead>
                    <TableHead className="text-right">Deposit Amount</TableHead>
                    <TableHead className="text-right">Closing Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overallLoading ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8"><Loader2 className="h-4 w-4 animate-spin mx-auto" /> Loading data...</TableCell></TableRow>
                  ) : error ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-destructive">{error}</TableCell></TableRow>
                  ) : reportData.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8">No data found for the selected date.</TableCell></TableRow>
                  ) : (
                    reportData.map((entry) => (
                      <TableRow key={entry.branch}>
                        <TableCell className="font-medium">{entry.branch}</TableCell>
                        <TableCell className="text-right">{formatNumber(entry.opening_balance)}</TableCell>
                        <TableCell className="text-right">{formatNumber(entry.received_amount)}</TableCell>
                        <TableCell className="text-right">{formatNumber(entry.deposit_amount)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatNumber(entry.closing_balance)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
                {/* 🔧 MODIFIED: Use the combined loading state */}
                {!overallLoading && !error && reportData.length > 0 && (
                  <TableFooter>
                    <TableRow className="font-bold bg-muted/50 hover:bg-muted">
                      <TableCell>Total</TableCell>
                      <TableCell className="text-right">{formatNumber(totals.opening)}</TableCell>
                      <TableCell className="text-right">{formatNumber(totals.received)}</TableCell>
                      <TableCell className="text-right">{formatNumber(totals.deposited)}</TableCell>
                      <TableCell className="text-right">{formatNumber(totals.closing)}</TableCell>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}