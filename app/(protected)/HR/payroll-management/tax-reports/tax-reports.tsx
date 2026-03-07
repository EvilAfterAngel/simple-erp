"use client";

import { useState, useEffect, useCallback } from "react";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

// UI Components
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle,} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

// Icons
import {
  Loader2, Search, Download, Printer, FileText, BarChart3,
  PieChart, TrendingUp, Calendar, Filter, Users, DollarSign,
  Percent, Building, CreditCard, Eye, Plus, Trash2,
  AlertCircle, CheckCircle, Clock, CalendarDays, FileSpreadsheet,
  ExternalLink, Copy, ChevronRight,
  RefreshCw
} from "lucide-react";

// Server Actions
import { formatCurrency, formatDate, formatPercentage } from "@/lib/utils/utils";

// Types
import * as T from "../types/payroll-types";
import { getPayrollPeriods } from "../actions/payroll-actions";
import { deleteTaxReport, downloadTaxReport, generateTaxReport, getTaxReportById, getTaxReports } from "../actions/tax-report-actions";
import { adaptPayrollPeriod, adaptEmployee } from "../utils/adapters";

interface TaxReport {
  id: number;
  period: T.PayrollPeriod;
  generated_by: {
    id: number;
    full_name: string;
    email: string;
  };
  status: 'DRAFT' | 'GENERATED' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  total_taxable_income: string;
  total_tax_deducted: string;
  total_employees: number;
  notes?: string;
  created_at: string;
  submitted_date?: string;
  approved_date?: string;
  file_url?: string;
  tax_breakdown: {
    basic_salary: number;
    allowances: number;
    overtime: number;
    bonus: number;
    other_income: number;
  };
  deduction_breakdown: {
    income_tax: number;
    provident_fund: number;
    other_deductions: number;
  };
}

interface TaxSummary {
  period: string;
  total_tax_collected: number;
  total_employees: number;
  average_tax_per_employee: number;
  tax_slabs_used: string[];
}

const ITEMS_PER_PAGE = 10;
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June", 
  "July", "August", "September", "October", "November", "December"
];

export default function TaxReportsPage() {
  const { can } = useAuth();
  
  // Add permission check at the beginning
  if (!can("view")) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-2xl font-bold mb-2">Feature Coming Soon</h2>
            <p className="text-muted-foreground mb-6">
              Tax report feature is under development.
            </p>
            <Button asChild>
              <Link href="/HR/payroll-management">
                Back to Payroll
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  const [reports, setReports] = useState<TaxReport[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch] = useDebounce(searchQuery, 500);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [periods, setPeriods] = useState<T.PayrollPeriod[]>([]);
  
  // Generate dialog states
  const [generateDialogOpen, setGenerateDialogOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [notes, setNotes] = useState("");
  
  // View dialog states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<TaxReport | null>(null);
  
  // Delete dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<TaxReport | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchTaxReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        page_size: ITEMS_PER_PAGE.toString(),
      });
      
      if (debouncedSearch) {
        params.append("search", debouncedSearch);
      }
      
      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }
      
      if (periodFilter !== "all") {
        params.append("period", periodFilter);
      }
      
      const { results, count } = await getTaxReports(params);
      // Adapt the reports if needed
      const adaptedReports = results.map((report: any) => ({
        ...report,
        period: adaptPayrollPeriod(report.period),
        generated_by: report.generated_by ? adaptEmployee(report.generated_by) : { id: 0, full_name: 'Unknown', email: '' },
        tax_breakdown: report.tax_breakdown || {
          basic_salary: 0,
          allowances: 0,
          overtime: 0,
          bonus: 0,
          other_income: 0,
        },
        deduction_breakdown: report.deduction_breakdown || {
          income_tax: 0,
          provident_fund: 0,
          other_deductions: 0,
        },
      }));
      setReports(adaptedReports);
      setTotalCount(count || adaptedReports.length);
    } catch (error) {
      toast.error("Failed to load tax reports");
      console.error("Error fetching tax reports:", error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter, periodFilter]);

  const fetchPeriods = async () => {
    try {
      const { results } = await getPayrollPeriods();
      const adaptedPeriods = results.map(adaptPayrollPeriod);
      setPeriods(adaptedPeriods);
    } catch (error) {
      console.error("Failed to load periods:", error);
    }
  };

  useEffect(() => {
    fetchPeriods();
    fetchTaxReports();
  }, [fetchTaxReports]);

  const handleGenerateReport = async () => {
    if (!selectedPeriod || !can("add")) {
      toast.error("Please select a period and ensure you have permission");
      return;
    }

    setGenerating(true);
    try {
      await generateTaxReport({
        period_id: parseInt(selectedPeriod),
        notes: notes.trim() || undefined,
      });
      
      toast.success("Tax report generated successfully");
      setGenerateDialogOpen(false);
      setSelectedPeriod("");
      setNotes("");
      fetchTaxReports();
    } catch (error: any) {
      toast.error(error.message || "Failed to generate tax report");
      console.error("Error generating tax report:", error);
    } finally {
      setGenerating(false);
    }
  };

  const handleViewReport = async (reportId: number) => {
    try {
      const report = await getTaxReportById(reportId);
      setSelectedReport({
        ...report,
        period: adaptPayrollPeriod(report.period),
        generated_by: report.generated_by ? adaptEmployee(report.generated_by) : { id: 0, full_name: 'Unknown', email: '' },
      });
      setViewDialogOpen(true);
    } catch (error) {
      toast.error("Failed to load report details");
    }
  };

  const handleDownloadReport = async (reportId: number, format: 'pdf' | 'excel' | 'csv') => {
    try {
      await downloadTaxReport(reportId, format);
      toast.success(`Downloading ${format.toUpperCase()} report...`);
    } catch (error) {
      toast.error(`Failed to download ${format} report`);
    }
  };

  const handleDeleteClick = (report: TaxReport) => {
    if (!can("delete")) {
      toast.error("You don't have permission to delete tax reports");
      return;
    }
    
    if (report.status !== 'DRAFT') {
      toast.error("Only draft reports can be deleted");
      return;
    }
    
    setReportToDelete(report);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!reportToDelete || !can("delete")) return;
    
    setIsDeleting(true);
    try {
      await deleteTaxReport(reportToDelete.id);
      toast.success("Tax report deleted successfully");
      setDeleteDialogOpen(false);
      fetchTaxReports();
    } catch (error) {
      toast.error("Failed to delete tax report");
    } finally {
      setIsDeleting(false);
      setReportToDelete(null);
    }
  };

  const getStatusBadge = (status: TaxReport['status']) => {
    const variants: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
      DRAFT: {
        bg: "bg-yellow-100 text-yellow-800 border-yellow-200",
        text: "Draft",
        icon: <FileText className="h-3 w-3 mr-1" />
      },
      GENERATED: {
        bg: "bg-blue-100 text-blue-800 border-blue-200",
        text: "Generated",
        icon: <BarChart3 className="h-3 w-3 mr-1" />
      },
      SUBMITTED: {
        bg: "bg-purple-100 text-purple-800 border-purple-200",
        text: "Submitted",
        icon: <Clock className="h-3 w-3 mr-1" />
      },
      APPROVED: {
        bg: "bg-green-100 text-green-800 border-green-200",
        text: "Approved",
        icon: <CheckCircle className="h-3 w-3 mr-1" />
      },
      REJECTED: {
        bg: "bg-red-100 text-red-800 border-red-200",
        text: "Rejected",
        icon: <AlertCircle className="h-3 w-3 mr-1" />
      },
    };
    
    const variant = variants[status] || variants.DRAFT;
    
    return (
      <Badge variant="outline" className={variant.bg}>
        {variant.icon}
        {variant.text}
      </Badge>
    );
  };

  const calculateTaxSummary = (): TaxSummary[] => {
    return reports.map(report => ({
      period: `${report.period.month_display || MONTH_NAMES[report.period.month - 1]} ${report.period.year}`,
      total_tax_collected: report.deduction_breakdown.income_tax || 0,
      total_employees: report.total_employees,
      average_tax_per_employee: (report.deduction_breakdown.income_tax || 0) / (report.total_employees || 1),
      tax_slabs_used: ["0-350,000: 0%", "350,001-450,000: 5%", "450,001-750,000: 10%"]
    }));
  };

  const taxSummary = calculateTaxSummary();
  const totalTaxCollected = taxSummary.reduce((sum, item) => sum + item.total_tax_collected, 0);
  const totalEmployees = taxSummary.reduce((sum, item) => sum + item.total_employees, 0);
  
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  return (
    <div className="container mx-auto p-6">
      <Toaster />
      
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Tax Reports</h1>
            <p className="text-muted-foreground">
              Generate, view, and manage income tax reports and filings
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => fetchTaxReports()} disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
            
            {can("add") && (
              <Button onClick={() => setGenerateDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Tax Collected</p>
                  <p className="text-2xl font-bold mt-2">{formatCurrency(totalTaxCollected)}</p>
                </div>
                <div className="p-3 rounded-lg bg-green-100">
                  <DollarSign className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Across all periods
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Reports</p>
                  <p className="text-2xl font-bold mt-2">{totalCount}</p>
                </div>
                <div className="p-3 rounded-lg bg-blue-100">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {reports.filter(r => r.status === 'APPROVED').length} approved
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Employees Covered</p>
                  <p className="text-2xl font-bold mt-2">{totalEmployees}</p>
                </div>
                <div className="p-3 rounded-lg bg-purple-100">
                  <Users className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Average tax per employee: {formatCurrency(totalTaxCollected / (totalEmployees || 1))}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Next Filing</p>
                  <p className="text-2xl font-bold mt-2">15th</p>
                </div>
                <div className="p-3 rounded-lg bg-amber-100">
                  <Calendar className="h-6 w-6 text-amber-600" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Quarterly tax filing deadline
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="reports" className="space-y-6">
          <TabsList>
            <TabsTrigger value="reports">
              <FileText className="mr-2 h-4 w-4" />
              Reports
            </TabsTrigger>
            <TabsTrigger value="analytics">
              <BarChart3 className="mr-2 h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="filing">
              <CalendarDays className="mr-2 h-4 w-4" />
              Filing Calendar
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Percent className="mr-2 h-4 w-4" />
              Tax Settings
            </TabsTrigger>
          </TabsList>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-6">
            {/* Filters */}
            <Card>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label>Search</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <Input
                        placeholder="Search by period or generated by..."
                        className="pl-10"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Filter by status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="DRAFT">Draft</SelectItem>
                        <SelectItem value="GENERATED">Generated</SelectItem>
                        <SelectItem value="SUBMITTED">Submitted</SelectItem>
                        <SelectItem value="APPROVED">Approved</SelectItem>
                        <SelectItem value="REJECTED">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Payroll Period</Label>
                    <Select value={periodFilter} onValueChange={setPeriodFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Filter by period" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Periods</SelectItem>
                        {periods.map((period) => (
                          <SelectItem key={period.id} value={period.id.toString()}>
                            {period.month_display || MONTH_NAMES[period.month - 1]} {period.year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Actions</Label>
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={() => {
                        setStatusFilter("all");
                        setPeriodFilter("all");
                        setSearchQuery("");
                      }}>
                        <Filter className="mr-2 h-4 w-4" />
                        Clear Filters
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Reports Table */}
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Period</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Taxable Income</TableHead>
                      <TableHead>Tax Deducted</TableHead>
                      <TableHead>Employees</TableHead>
                      <TableHead>Generated By</TableHead>
                      <TableHead>Created Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                        </TableCell>
                      </TableRow>
                    ) : reports.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          {can("add") ? (
                            <div className="flex flex-col items-center gap-4">
                              <FileText className="h-12 w-12 text-muted-foreground opacity-50" />
                              <div>
                                <h3 className="text-lg font-semibold">No tax reports found</h3>
                                <p className="text-muted-foreground">
                                  Generate your first tax report to get started
                                </p>
                              </div>
                              <Button onClick={() => setGenerateDialogOpen(true)}>
                                <Plus className="mr-2 h-4 w-4" />
                                Generate First Report
                              </Button>
                            </div>
                          ) : (
                            "No tax reports available"
                          )}
                        </TableCell>
                      </TableRow>
                    ) : (
                      reports.map((report) => (
                        <TableRow key={report.id} className="hover:bg-muted/50">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <div className="font-medium">
                                  {report.period.month_display || MONTH_NAMES[report.period.month - 1]} {report.period.year}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  Period ID: {report.period.id}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            {getStatusBadge(report.status)}
                          </TableCell>
                          
                          <TableCell>
                            <div className="font-medium">
                              {formatCurrency(parseFloat(report.total_taxable_income))}
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <div className="font-medium text-red-600">
                              {formatCurrency(parseFloat(report.total_tax_deducted))}
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-muted-foreground" />
                              <span>{report.total_employees}</span>
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <div className="max-w-[200px]">
                              <div className="font-medium truncate">{report.generated_by?.full_name || 'Unknown'}</div>
                              <div className="text-xs text-muted-foreground truncate">{report.generated_by?.email || ''}</div>
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            {formatDate(report.created_at)}
                          </TableCell>
                          
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewReport(report.id)}
                                title="View details"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              
                              {report.status === 'DRAFT' && can("delete") && (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDeleteClick(report)}
                                  title="Delete report"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                              
                              {report.file_url && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => window.open(report.file_url, '_blank')}
                                  title="Open file"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <CardFooter className="flex justify-center py-4">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <Button
                          variant="ghost"
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                      </PaginationItem>
                      
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }
                        
                        return (
                          <PaginationItem key={pageNum}>
                            <Button
                              variant={currentPage === pageNum ? "default" : "ghost"}
                              onClick={() => setCurrentPage(pageNum)}
                            >
                              {pageNum}
                            </Button>
                          </PaginationItem>
                        );
                      })}
                      
                      <PaginationItem>
                        <Button
                          variant="ghost"
                          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </CardFooter>
              )}
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Tax Collection Trend */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Tax Collection Trend
                  </CardTitle>
                  <CardDescription>
                    Monthly tax collection over the past year
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] flex items-center justify-center border rounded-lg">
                    <div className="text-center text-muted-foreground">
                      <BarChart3 className="h-12 w-12 mx-auto opacity-50" />
                      <p className="mt-2">Tax analytics chart coming soon</p>
                      <p className="text-sm">Integration with chart library needed</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Tax Slab Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Tax Slab Distribution</CardTitle>
                  <CardDescription>
                    Employees by tax slab bracket
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { slab: "0 - 350,000", employees: 45, percentage: 45 },
                      { slab: "350,001 - 450,000", employees: 25, percentage: 25 },
                      { slab: "450,001 - 750,000", employees: 15, percentage: 15 },
                      { slab: "750,001 - 1,150,000", employees: 10, percentage: 10 },
                      { slab: "1,150,001+", employees: 5, percentage: 5 },
                    ].map((item, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm font-medium">{item.slab}</span>
                          <span className="text-sm text-muted-foreground">
                            {item.employees} employees ({item.percentage}%)
                          </span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary"
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Top Tax Payers */}
              <Card>
                <CardHeader>
                  <CardTitle>Top 5 Tax Payers</CardTitle>
                  <CardDescription>
                    Employees with highest tax contributions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { name: "John Smith", tax: 125000, income: 1850000 },
                      { name: "Sarah Johnson", tax: 112000, income: 1650000 },
                      { name: "Michael Chen", tax: 98000, income: 1450000 },
                      { name: "Emily Davis", tax: 87500, income: 1280000 },
                      { name: "Robert Wilson", tax: 76500, income: 1150000 },
                    ].map((employee, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <div className="font-medium">{employee.name}</div>
                          <div className="text-sm text-muted-foreground">
                            Income: {formatCurrency(employee.income)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-red-600">
                            {formatCurrency(employee.tax)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Tax rate: {formatPercentage(employee.tax / employee.income)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Filing Calendar Tab */}
          <TabsContent value="filing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Tax Filing Calendar</CardTitle>
                <CardDescription>
                  Important tax filing deadlines and reminders
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { 
                      title: "Quarter 1 Filing", 
                      dueDate: "April 15, 2024", 
                      status: "upcoming",
                      period: "Jan - Mar 2024",
                      description: "First quarter income tax filing"
                    },
                    { 
                      title: "Quarter 2 Filing", 
                      dueDate: "July 15, 2024", 
                      status: "upcoming",
                      period: "Apr - Jun 2024",
                      description: "Second quarter income tax filing"
                    },
                    { 
                      title: "Quarter 3 Filing", 
                      dueDate: "October 15, 2024", 
                      status: "upcoming",
                      period: "Jul - Sep 2024",
                      description: "Third quarter income tax filing"
                    },
                    { 
                      title: "Annual Return", 
                      dueDate: "December 31, 2024", 
                      status: "upcoming",
                      period: "Full Year 2024",
                      description: "Annual tax return submission"
                    },
                  ].map((item, index) => (
                    <div key={index} className="flex items-start gap-4 p-4 border rounded-lg">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${
                        item.status === 'completed' ? 'bg-green-100' : 
                        item.status === 'overdue' ? 'bg-red-100' : 'bg-blue-100'
                      }`}>
                        <Calendar className={`h-6 w-6 ${
                          item.status === 'completed' ? 'text-green-600' : 
                          item.status === 'overdue' ? 'text-red-600' : 'text-blue-600'
                        }`} />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold">{item.title}</h3>
                          <Badge variant={
                            item.status === 'completed' ? 'default' :
                            item.status === 'overdue' ? 'destructive' : 'secondary'
                          }>
                            {item.status === 'completed' ? 'Completed' :
                             item.status === 'overdue' ? 'Overdue' : 'Upcoming'}
                          </Badge>
                        </div>
                        
                        <p className="text-sm text-muted-foreground mt-1">
                          {item.description} • Period: {item.period}
                        </p>
                        
                        <div className="flex items-center gap-4 mt-2">
                          <div className="flex items-center gap-1 text-sm">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            Due: {item.dueDate}
                          </div>
                          
                          <div className="text-sm text-muted-foreground">
                            30 days remaining
                          </div>
                        </div>
                      </div>
                      
                      <Button variant="outline" size="sm">
                        Set Reminder
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tax Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Tax Configuration</CardTitle>
                <CardDescription>
                  Configure tax calculation settings and rules
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <h3 className="font-semibold">Tax Slabs (Bangladesh)</h3>
                  <div className="space-y-3">
                    {T.TAX_SLABS?.map((slab: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <div className="font-medium">{slab.label || `Slab ${index + 1}`}</div>
                          <div className="text-sm text-muted-foreground">
                            {formatCurrency(slab.min)} - {slab.max ? formatCurrency(slab.max) : 'Above'}
                          </div>
                        </div>
                        <Badge variant="outline">
                          {slab.rate === 0 ? 'Tax Free' : `${(slab.rate * 100)}%`}
                        </Badge>
                      </div>
                    )) || (
                      <div className="text-center py-4 text-muted-foreground">
                        No tax slabs configured
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-semibold">Exemptions & Allowances</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Basic Exemption Threshold</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          defaultValue={350000}
                          className="flex-1"
                        />
                        <span className="text-sm text-muted-foreground">BDT</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Minimum tax-free income for individuals
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>HRA Exemption Limit</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          defaultValue={300000}
                          className="flex-1"
                        />
                        <span className="text-sm text-muted-foreground">BDT/year</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Maximum annual House Rent Allowance exemption
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Medical Exemption Limit</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          defaultValue={120000}
                          className="flex-1"
                        />
                        <span className="text-sm text-muted-foreground">BDT/year</span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Investment Rebate %</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          defaultValue={15}
                          className="flex-1"
                        />
                        <span className="text-sm text-muted-foreground">%</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Percentage of investment eligible for tax rebate
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-semibold">Filing Settings</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Filing Authority Name</Label>
                      <Input
                        placeholder="e.g., National Board of Revenue"
                        defaultValue="National Board of Revenue"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Tax Identification Number (TIN)</Label>
                      <Input
                        placeholder="Enter company TIN"
                        defaultValue="123456789"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Default Payment Method</Label>
                      <Select defaultValue="bank">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bank">Bank Transfer</SelectItem>
                          <SelectItem value="cash">Cash Payment</SelectItem>
                          <SelectItem value="online">Online Payment</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Auto-generate Reports</Label>
                      <Select defaultValue="monthly">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="annually">Annually</SelectItem>
                          <SelectItem value="manual">Manual Only</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </CardContent>
              
              <CardFooter className="flex justify-end gap-3">
                <Button variant="outline">Reset to Defaults</Button>
                <Button>Save Settings</Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Generate Report Dialog */}
      <Dialog open={generateDialogOpen} onOpenChange={setGenerateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Generate Tax Report</DialogTitle>
            <DialogDescription>
              Create a new tax report for a specific payroll period
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="period">Payroll Period *</Label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger>
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  {periods.map((period) => (
                    <SelectItem key={period.id} value={period.id.toString()}>
                      {period.month_display || MONTH_NAMES[period.month - 1]} {period.year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Select the payroll period for which you want to generate tax report
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any notes or comments about this report..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                These notes will be included in the report documentation
              </p>
            </div>
            
            <div className="rounded-lg bg-muted p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <span className="font-medium">What will be included?</span>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Total taxable income for all employees</li>
                <li>• Tax deductions by slab rate</li>
                <li>• Employee-wise tax breakdown</li>
                <li>• Tax payment recommendations</li>
                <li>• Compliance checklist</li>
              </ul>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setGenerateDialogOpen(false)}
              disabled={generating}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleGenerateReport}
              disabled={generating || !selectedPeriod}
            >
              {generating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Generate Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Report Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tax Report Details</DialogTitle>
            <DialogDescription>
              Detailed view of tax report calculations and breakdown
            </DialogDescription>
          </DialogHeader>
          
          {selectedReport && (
            <div className="space-y-6 py-4">
              {/* Report Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-lg">
                    {selectedReport.period.month_display || MONTH_NAMES[selectedReport.period.month - 1]} {selectedReport.period.year} Tax Report
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Generated on {formatDate(selectedReport.created_at, 'PPP')}
                  </p>
                </div>
                {getStatusBadge(selectedReport.status)}
              </div>

              <Separator />

              {/* Key Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Taxable Income</p>
                  <p className="text-xl font-bold">
                    {formatCurrency(parseFloat(selectedReport.total_taxable_income))}
                  </p>
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Tax Deducted</p>
                  <p className="text-xl font-bold text-red-600">
                    {formatCurrency(parseFloat(selectedReport.total_tax_deducted))}
                  </p>
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Employees</p>
                  <p className="text-xl font-bold">{selectedReport.total_employees}</p>
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Avg Tax/Employee</p>
                  <p className="text-xl font-bold">
                    {formatCurrency(parseFloat(selectedReport.total_tax_deducted) / (selectedReport.total_employees || 1))}
                  </p>
                </div>
              </div>

              {/* Income Breakdown */}
              <div className="space-y-3">
                <h4 className="font-semibold">Income Breakdown</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Basic Salary</span>
                    <span>{formatCurrency(selectedReport.tax_breakdown.basic_salary || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Allowances</span>
                    <span>{formatCurrency(selectedReport.tax_breakdown.allowances || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Overtime</span>
                    <span>{formatCurrency(selectedReport.tax_breakdown.overtime || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Bonus</span>
                    <span>{formatCurrency(selectedReport.tax_breakdown.bonus || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Other Income</span>
                    <span>{formatCurrency(selectedReport.tax_breakdown.other_income || 0)}</span>
                  </div>
                </div>
              </div>

              {/* Deduction Breakdown */}
              <div className="space-y-3">
                <h4 className="font-semibold">Deduction Breakdown</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Income Tax</span>
                    <span className="text-red-600">
                      {formatCurrency(selectedReport.deduction_breakdown.income_tax || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Provident Fund</span>
                    <span>{formatCurrency(selectedReport.deduction_breakdown.provident_fund || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Other Deductions</span>
                    <span>{formatCurrency(selectedReport.deduction_breakdown.other_deductions || 0)}</span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {selectedReport.notes && (
                <div className="space-y-2">
                  <h4 className="font-semibold">Notes</h4>
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-sm">{selectedReport.notes}</p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => handleDownloadReport(selectedReport.id, 'pdf')}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Download PDF
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => handleDownloadReport(selectedReport.id, 'excel')}
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Export Excel
                </Button>
                
                {selectedReport.status === 'DRAFT' && can("change") && (
                  <Button variant="default">
                    Submit for Approval
                  </Button>
                )}
                
                {selectedReport.status === 'SUBMITTED' && can("change") && (
                  <Button variant="default">
                    Approve Report
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              Delete Tax Report
            </DialogTitle>
            <DialogDescription className="space-y-4">
              <p className="font-medium">
                Are you sure you want to delete the tax report for{" "}
                {reportToDelete && `${reportToDelete.period.month_display || MONTH_NAMES[reportToDelete.period.month - 1]} ${reportToDelete.period.year}`}?
              </p>
              
              <div className="rounded-lg bg-red-50 p-4 border border-red-200">
                <p className="text-sm font-medium text-red-800 mb-2">This action will:</p>
                <ul className="text-sm text-red-700 list-disc pl-4 space-y-1">
                  <li>Permanently delete this tax report</li>
                  <li>Remove all associated calculations</li>
                  <li>Cannot be undone</li>
                </ul>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}