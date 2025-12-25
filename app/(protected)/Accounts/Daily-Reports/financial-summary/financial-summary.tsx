'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, subDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import type { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { getFinancialSummary } from '../actions/ReportActions';
import { FinancialSummary } from '../types/ReportTypes';
import Link from 'next/link';

const formatCurrency = (amount: number): string => {
  return `TK ${amount.toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function FinancialSummaryPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string | undefined>();
  const [startDate, setStartDate] = useState<Date | undefined>(subDays(new Date(), 29));
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingFilters, setIsLoadingFilters] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const branchesData = await getAllBranches();
        setBranches(Array.isArray(branchesData) ? branchesData : []);
      } catch (err) {
        console.error('Failed to load branches', err);
        setError('Could not load branches for filtering.');
      } finally {
        setIsLoadingFilters(false);
      }
    };
    fetchBranches();
  }, []);
  
  const handleGenerateReport = async () => {
    if (!selectedBranch || !startDate || !endDate) {
      setError('Please select a branch and both a start and end date.');
      return;
    }

    if (startDate > endDate) {
      setError('Start date cannot be after the end date.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setSummary(null);

    try {
      const formattedStartDate = format(startDate, 'yyyy-MM-dd');
      const formattedEndDate = format(endDate, 'yyyy-MM-dd');
      const data = await getFinancialSummary(parseInt(selectedBranch, 10), formattedStartDate, formattedEndDate);
      setSummary(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to generate report: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  const totalInflow = summary ? summary.total_sales + summary.total_other_income : 0;
  const totalOutflow = summary ? summary.total_supplier_payments + summary.total_expenses : 0;
  const netResult = totalInflow - totalOutflow;

  return (
    <div className="container mx-auto py-6">
      <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                    {/* NOTE: This implementation uses a static Link to navigate back to /Sale */}
                    <Link href="/Accounts/daily-reports">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Link>
                </Button>
            </div>
      <Card>
        <CardHeader>
          <CardTitle>Financial Summary Report</CardTitle>
          <CardDescription>
            Get a high-level overview of financial performance for a specific branch and date range.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 items-center">
            <Select
              value={selectedBranch}
              onValueChange={setSelectedBranch}
              disabled={isLoadingFilters}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a Branch" />
              </SelectTrigger>
              <SelectContent>
                {branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id.toString()}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={"outline"}
                  className={cn("w-full justify-start text-left font-normal", !startDate && "text-muted-foreground")}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, "LLL dd, y") : <span>Pick a start date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={setStartDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={"outline"}
                  className={cn("w-full justify-start text-left font-normal", !endDate && "text-muted-foreground")}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, "LLL dd, y") : <span>Pick an end date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={setEndDate}
                  disabled={startDate ? { before: startDate } : undefined}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Button onClick={handleGenerateReport} disabled={isLoading || !selectedBranch}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Generate Report
            </Button>
          </div>
          
          {error && <p className="text-center text-destructive py-4">{error}</p>}
          
          {isLoading && (
             <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                Generating summary...
              </div>
          )}

          {summary && !isLoading && (
            <div className="rounded-md border mt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-medium">Metric</TableHead>
                    <TableHead className="font-medium text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Total Sales</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(summary.total_sales)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Total Other Income</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(summary.total_other_income)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Total In flow</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(totalInflow)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Total Supplier Payments</TableCell>
                    <TableCell className="text-right font-medium">({formatCurrency(summary.total_supplier_payments)})</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Total Expenses</TableCell>
                    <TableCell className="text-right font-medium">({formatCurrency(summary.total_expenses)})</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Total Out flow</TableCell>
                    <TableCell className="text-right font-medium">({formatCurrency(totalOutflow)})</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">NET OPERATING RESULT</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(netResult)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}