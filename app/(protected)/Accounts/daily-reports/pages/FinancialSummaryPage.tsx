//app\(protected)\Accounts\daily-reports\pages\FinancialSummaryPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, subDays } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Calendar as CalendarIcon, ArrowLeft, RefreshCw, AlertCircle } from "lucide-react";

// Types
// Assuming FinancialSummary is defined here or imported into this file
import { FinancialSummary } from "../../types/account-types"; // Corrected path
import { Branch } from "@/app/(protected)/Settings/branch/types/branchtypes";

// Actions
import { getFinancialSummary } from "../../actions/account-actions"; // Ensure this is exported
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 2,
  }).format(amount);
};

export default function FinancialSummaryPage() {
  const router = useRouter();
  const { can } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]); // Explicitly type branches
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 29));
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingBranches, setIsLoadingBranches] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canView = can("view_report"); // Ensure 'view_report' permission is appropriate for this page

  useEffect(() => {
    const fetchBranches = async () => {
      setIsLoadingBranches(true);
      try {
        const data = await getAllBranches();
        setBranches(Array.isArray(data) ? data : []);
      } catch (err) {
        toast.error("Could not load branches for filtering.");
        console.error("Error fetching branches:", err);
        setError("Failed to load branches.");
      } finally {
        setIsLoadingBranches(false);
      }
    };
    if (canView) {
      fetchBranches();
    }
  }, [canView]);

  const handleGenerateReport = async () => {
    setError(null); // Clear previous errors

    if (!selectedBranch) {
      setError("Please select a branch.");
      return;
    }
    if (!startDate || !endDate) {
      setError("Please select both a start and end date.");
      return;
    }
    if (startDate > endDate) {
      setError("Start date cannot be after the end date.");
      return;
    }

    setIsLoading(true);
    try {
      const formattedStartDate = format(startDate, "yyyy-MM-dd");
      const formattedEndDate = format(endDate, "yyyy-MM-dd");
      const data = await getFinancialSummary(parseInt(selectedBranch, 10), formattedStartDate, formattedEndDate);

      // Handle potential API errors returned in the data object
      if (data && "error" in data && data.error) {
        // Convert error to string if it's an object
        const errorMessage = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
        throw new Error(errorMessage);
      }
      setSummary(data as FinancialSummary); // Cast to FinancialSummary
    } catch (err: any) {
      toast.error(err.message || "Failed to generate report");
      setError(err instanceof Error ? err.message : "Failed to generate report.");
      setSummary(null); // Clear summary on error
    } finally {
      setIsLoading(false);
    }
  };

  const totalInflow = summary ? summary.total_sales + summary.total_other_income : 0;
  const totalOutflow = summary ? summary.total_supplier_payments + summary.total_expenses : 0;
  const netResult = totalInflow - totalOutflow;

  if (!canView) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <p className="text-muted-foreground">You don't have permission to view this report.</p>
        <Button variant="outline" className="mt-4" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
      </div>
    );
  }

  if (isLoadingBranches) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="ml-2 text-muted-foreground">Loading branches...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Financial Summary</h2>
          <p className="text-muted-foreground text-sm">Get a high-level overview of financial performance</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Report Filters</CardTitle>
          <CardDescription>Select a branch and date range to generate the financial summary.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="text-sm font-medium block mb-2">Branch</label>
              <Select value={selectedBranch} onValueChange={setSelectedBranch} disabled={isLoadingBranches || isLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a Branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch: Branch) => ( // Explicitly type branch
                    <SelectItem key={branch.id} value={branch.id.toString()}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium block mb-2">Start Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal" disabled={isLoading}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "LLL dd, y") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(date) => date && setStartDate(date)}
                    initialFocus
                    captionLayout="dropdown"
                    fromYear={new Date().getFullYear() - 10}
                    toYear={new Date().getFullYear()}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <label className="text-sm font-medium block mb-2">End Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal" disabled={isLoading}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "LLL dd, y") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={(date) => date && setEndDate(date)}
                    disabled={startDate ? { before: startDate } : undefined}
                    initialFocus
                    captionLayout="dropdown"
                    fromYear={new Date().getFullYear() - 10}
                    toYear={new Date().getFullYear()}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <Button onClick={handleGenerateReport} disabled={isLoading || !selectedBranch || !startDate || !endDate} className="w-full">
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                {isLoading ? "Generating..." : "Generate Report"}
              </Button>
            </div>
          </div>
          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {isLoading && (
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="mt-2 text-muted-foreground">Generating summary...</p>
        </div>
      )}

      {summary && !isLoading && (
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-md border">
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
                  <TableRow className="bg-muted/30">
                    <TableCell className="font-bold">Total Inflow</TableCell>
                    <TableCell className="text-right font-bold">{formatCurrency(totalInflow)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Total Supplier Payments</TableCell>
                    <TableCell className="text-right font-medium text-red-600">({formatCurrency(summary.total_supplier_payments)})</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Total Expenses</TableCell>
                    <TableCell className="text-right font-medium text-red-600">({formatCurrency(summary.total_expenses)})</TableCell>
                  </TableRow>
                  <TableRow className="bg-muted/30">
                    <TableCell className="font-bold">Total Outflow</TableCell>
                    <TableCell className="text-right font-bold text-red-600">({formatCurrency(totalOutflow)})</TableCell>
                  </TableRow>
                  <TableRow className="border-t-2">
                    <TableCell className="font-bold text-lg">NET OPERATING RESULT</TableCell>
                    <TableCell className={`text-right font-bold text-lg ${netResult >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {formatCurrency(netResult)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
      {!summary && !isLoading && !isLoadingBranches && !error && canView && (
        <div className="text-center py-12 text-muted-foreground">
          <p>Select your filters and click "Generate Report" to see the financial summary.</p>
        </div>
      )}
    </div>
  );
}