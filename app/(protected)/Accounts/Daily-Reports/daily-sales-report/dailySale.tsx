'use client';

import { useState, useEffect, useMemo } from 'react';
import { addDays, format } from 'date-fns';
import { ArrowLeft, Calendar as CalendarIcon, Loader2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { DailySalesReport as DailySalesReportType } from '../types/ReportTypes';
import { formatCurrency } from '@/lib/utils/utils';
import { Organization } from '@/app/(protected)/Settings/organization/types/organization';
import { getPublicOrganization } from '@/app/(protected)/Settings/organization/actions/organization';
import { useAuth } from '@/context/AuthContext';
import PrintDailySalesReport from './PrintDailySalesReport';
import { getDailySalesReport } from '../actions/ReportActions';
import Link from 'next/link';

export default function DailySalesReportPage() {
  const { user } = useAuth();
  const [reportData, setReportData] = useState<DailySalesReportType | null>(null);
  const [startDate, setStartDate] = useState<Date | undefined>(addDays(new Date(), -7));
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [companyDetails, setCompanyDetails] = useState<Organization | null>(null);
  const [isCompanyDetailsLoading, setIsCompanyDetailsLoading] = useState(true);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      setIsCompanyDetailsLoading(true);
      try {
        const details = await getPublicOrganization(); 
        setCompanyDetails(details);
      } catch (err) {
        console.error("Failed to fetch company details:", err);
        setCompanyDetails(null); 
      } finally {
        setIsCompanyDetailsLoading(false);
      }
    };
    fetchDetails();
  }, []);
  
  useEffect(() => {
    if (!startDate || !endDate) {
      setReportData(null);
      setError("Please select both a start and an end date.");
      setIsLoading(false);
      return;
    }
    if (startDate > endDate) {
        setError("Start date cannot be after the end date.");
        setIsLoading(false);
        setReportData(null);
        return;
    }

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const fromDateStr = format(startDate, 'yyyy-MM-dd');
        const toDateStr = format(endDate, 'yyyy-MM-dd');
        
        const data = await getDailySalesReport(fromDateStr, toDateStr);
        setReportData(data);
      } catch (err)
 {
        setError(err instanceof Error ? err.message : 'Failed to load report');
        setReportData(null); 
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [startDate, endDate]);

  const sortedDates = useMemo(() => {
    if (!reportData?.daily_sales) return [];
    return Object.keys(reportData.daily_sales).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  }, [reportData]);

  const columnTotals = useMemo(() => {
    if (!reportData) return {};
    const totals: { [key: string]: number } = {};
    let grandTotal = 0;

    reportData.branches.forEach(branch => {
      totals[branch] = 0;
    });

    sortedDates.forEach(date => {
      reportData.branches.forEach(branch => {
        const sale = reportData.daily_sales[date]?.[branch] || 0;
        totals[branch] += sale;
      });
    });
    
    grandTotal = Object.values(totals).reduce((sum, val) => sum + val, 0);
    totals['grandTotal'] = grandTotal;

    return totals;
  }, [reportData, sortedDates]);

  const handlePrint = () => {
    setShowPrintPreview(true);
  };

   const totalSales = columnTotals['grandTotal'] || 0;
  const avgDailySales = totalSales / (sortedDates.length || 1);
  const topBranch = reportData?.branches.reduce((top, branch) => {
    if (!top) return branch;
    return (columnTotals[branch] || 0) > (columnTotals[top] || 0) ? branch : top;
  }, reportData?.branches[0] || '');

  const overallLoading = isLoading || isCompanyDetailsLoading;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      {showPrintPreview && (
        <PrintDailySalesReport
          onClose={() => setShowPrintPreview(false)}
          reportData={reportData}
          companyDetails={companyDetails}
          startDate={startDate}
          endDate={endDate}
          columnTotals={columnTotals}
          sortedDates={sortedDates}
        />
      )}
      <div className="max-w-6xl mx-auto no-print">
        <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                    {/* NOTE: This implementation uses a static Link to navigate back to /Sale */}
                    <Link href="/Accounts/daily-reports">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Link>
                </Button>
            </div>
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold">Daily Sales Report</h1>
            <p className="text-muted-foreground">
              Track sales performance across all branches
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button 
              onClick={handlePrint} 
              disabled={overallLoading || !reportData || sortedDates.length === 0}
            >
              <Printer className="mr-2 h-4 w-4" />
              Print Report
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Select a date range to view sales data</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Date Range</label>
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={`w-[180px] justify-start text-left font-normal ${
                        !startDate ? "text-muted-foreground" : ""
                      }`}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? (
                        format(startDate, "MMM dd, yyyy")
                      ) : (
                        <span>Pick a date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={setStartDate}
                      initialFocus
                      disabled={(date) => date > new Date() || date < new Date('2000-01-01')}
                    />
                  </PopoverContent>
                </Popover>
                <span className="self-center">to</span>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={`w-[180px] justify-start text-left font-normal ${
                        !endDate ? "text-muted-foreground" : ""
                      }`}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? (
                        format(endDate, "MMM dd, yyyy")
                      ) : (
                        <span>Pick a date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={endDate}
                      onSelect={setEndDate}
                      initialFocus
                      disabled={(date) => date > new Date() || date < new Date('2000-01-01')}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            
            <div className="grid gap-2">
              <label className="text-sm font-medium">Quick Filters</label>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    const today = new Date();
                    setStartDate(addDays(today, -7));
                    setEndDate(today);
                  }}
                >
                  Last 7 Days
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    const today = new Date();
                    setStartDate(addDays(today, -30));
                    setEndDate(today);
                  }}
                >
                  Last 30 Days
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    const today = new Date();
                    setStartDate(new Date(today.getFullYear(), today.getMonth(), 1));
                    setEndDate(today);
                  }}
                >
                  This Month
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        {reportData && sortedDates.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(totalSales)}</div>
                <p className="text-xs text-muted-foreground">
                  {sortedDates.length} days
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Avg. Daily Sales</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(avgDailySales)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Per day
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Top Branch</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {topBranch || "N/A"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Highest sales performer
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Sales Data Table for Screen */}
        <Card>
          <CardHeader>
            <CardTitle>
              Sales Data
              <span className="text-sm font-normal text-muted-foreground ml-2">
                ({sortedDates.length} days)
              </span>
            </CardTitle>
            <CardDescription>
              {startDate && endDate 
                ? `${format(startDate, "MMM dd, yyyy")} - ${format(endDate, "MMM dd, yyyy")}`
                : "Select a date range to view data"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-bold whitespace-nowrap">Date</TableHead>
                    {reportData?.branches.map(branch => (
                      <TableHead key={branch} className="text-right whitespace-nowrap">{branch}</TableHead>
                    ))}
                    <TableHead className="text-right font-bold whitespace-nowrap">Daily Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overallLoading ? (
                    <TableRow>
                      <TableCell colSpan={(reportData?.branches.length || 0) + 2} className="text-center h-24">
                        <div className="flex items-center justify-center">
                          <Loader2 className="h-6 w-6 animate-spin mr-2" />
                          Loading data...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : error ? (
                    <TableRow>
                      <TableCell colSpan={(reportData?.branches.length || 0) + 2} className="text-center h-24 text-destructive">
                        {error}
                      </TableCell>
                    </TableRow>
                  ) : sortedDates.length === 0 && (startDate && endDate) ? (
                    <TableRow>
                      <TableCell colSpan={(reportData?.branches.length || 0) + 2} className="text-center h-24">
                        No sales data found for this period.
                      </TableCell>
                    </TableRow>
                  ) : (
                    sortedDates.map(date => {
                      const dailyTotal = reportData!.branches.reduce((sum, branch) => sum + (reportData!.daily_sales[date]?.[branch] || 0), 0);
                      return (
                        <TableRow key={date}>
                          <TableCell className="font-medium whitespace-nowrap">
                            {format(new Date(date), 'MMM dd, yyyy')}
                          </TableCell>
                          {reportData!.branches.map(branch => (
                            <TableCell key={branch} className="text-right whitespace-nowrap">
                              {formatCurrency(reportData!.daily_sales[date]?.[branch])}
                            </TableCell>
                          ))}
                          <TableCell className="text-right font-bold whitespace-nowrap">
                            {formatCurrency(dailyTotal)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
                {!overallLoading && reportData && sortedDates.length > 0 && (
                  <TableFooter>
                    <TableRow className="bg-muted/50 font-bold">
                      <TableCell className="whitespace-nowrap">Total</TableCell>
                      {reportData.branches.map(branch => (
                        <TableCell key={branch} className="text-right whitespace-nowrap">
                          {formatCurrency(columnTotals[branch])}
                        </TableCell>
                      ))}
                      <TableCell className="text-right whitespace-nowrap">
                        {formatCurrency(columnTotals['grandTotal'])}
                      </TableCell>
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