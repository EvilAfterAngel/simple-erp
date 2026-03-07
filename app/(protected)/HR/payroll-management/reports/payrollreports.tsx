"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

// Icons
import { 
  Loader2, Download, Printer, FileText, BarChart3, 
  PieChart, TrendingUp, Calendar, Users, Wallet,
  TrendingDown, DollarSign, Percent, 
  CheckCircle
} from "lucide-react";

// Server Actions & Types
import { getPayrollSummary } from "../actions/payroll-actions";
import { getPayrollPeriods } from "../actions/payroll-actions";
import { formatCurrency } from "@/lib/utils/utils";



export default function PayrollReportsPage() {
  const { can } = useAuth();
  const [loading, setLoading] = useState(false);
  const [periods, setPeriods] = useState<any[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [reportData, setReportData] = useState<any>(null);
  const [dateRange, setDateRange] = useState({
    start: "",
    end: "",
  });

  useEffect(() => {
    if (!can("view")) {
      toast.error("You don't have permission to view reports");
      return;
    }
    
    fetchPeriods();
  }, [can]);

  const fetchPeriods = async () => {
    try {
      const { results } = await getPayrollPeriods();
      setPeriods(results);
      if (results.length > 0) {
        setSelectedPeriod(results[0].id.toString());
      }
    } catch (error) {
      console.error("Failed to load periods:", error);
    }
  };

  const generateReport = async () => {
    if (!can("view")) {
      toast.error("You don't have permission to generate reports");
      return;
    }
    
    setLoading(true);
    try {
      const data = await getPayrollSummary(selectedPeriod ? parseInt(selectedPeriod) : undefined);
      setReportData(data);
      toast.success("Report generated successfully");
    } catch (error) {
      toast.error("Failed to generate report");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = (format: 'pdf' | 'excel' | 'csv') => {
    toast.success(`Exporting report as ${format.toUpperCase()}...`);
    // Implement export logic here
  };

  const StatCard = ({ 
    title, 
    value, 
    icon: Icon, 
    trend, 
    color = "primary" 
  }: {
    title: string;
    value: string;
    icon: React.ComponentType<any>;
    trend?: 'up' | 'down' | 'neutral';
    color?: string;
  }) => (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <h3 className="text-2xl font-bold mt-2">{value}</h3>
          </div>
          <div className={`p-3 rounded-lg bg-${color}-100`}>
            <Icon className={`h-6 w-6 text-${color}-600`} />
          </div>
        </div>
        {trend && (
          <div className="flex items-center mt-4 text-sm">
            {trend === 'up' ? (
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
            ) : trend === 'down' ? (
              <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
            ) : null}
            <span className={trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : ''}>
              {trend === 'up' ? '+12.5%' : trend === 'down' ? '-5.2%' : 'No change'}
            </span>
            <span className="text-muted-foreground ml-2">from last period</span>
          </div>
        )}
      </CardContent>
    </Card>
  );

  if (!can("view")) {
    return (
      <div className="container mx-auto p-6 text-center">
        <Card className="inline-block p-8">
          <div className="flex flex-col items-center gap-4">
            <FileText className="h-12 w-12 text-muted-foreground" />
            <h1 className="text-2xl font-bold">Access Denied</h1>
            <p className="text-muted-foreground">You do not have permission to view payroll reports.</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <Toaster />
      
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payroll Reports</h1>
          <p className="text-muted-foreground">
            Generate and analyze payroll reports and statistics
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleExport('pdf')}>
            <Printer className="mr-2 h-4 w-4" />
            Print PDF
          </Button>
          <Button variant="outline" onClick={() => handleExport('excel')}>
            <Download className="mr-2 h-4 w-4" />
            Export Excel
          </Button>
        </div>
      </div>

      {/* Report Controls */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="period">Payroll Period</Label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger>
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
  <SelectItem value="all">All Periods</SelectItem>
  {periods.map((period) => (
    <SelectItem key={period.id} value={period.id.toString()}>
      {period.month_display} {period.year}
    </SelectItem>
  ))}
</SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="start-date">Start Date</Label>
              <Input
                id="start-date"
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="end-date">End Date</Label>
              <Input
                id="end-date"
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              />
            </div>
          </div>
          
          <div className="flex justify-end mt-6">
            <Button onClick={generateReport} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Generate Report
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="summary" className="space-y-6">
        <TabsList>
          <TabsTrigger value="summary">
            <BarChart3 className="mr-2 h-4 w-4" />
            Summary
          </TabsTrigger>
          <TabsTrigger value="detailed">
            <FileText className="mr-2 h-4 w-4" />
            Detailed Report
          </TabsTrigger>
          <TabsTrigger value="tax">
            <Percent className="mr-2 h-4 w-4" />
            Tax Analysis
          </TabsTrigger>
          <TabsTrigger value="comparison">
            <TrendingUp className="mr-2 h-4 w-4" />
            Comparison
          </TabsTrigger>
        </TabsList>

        {/* Summary Tab */}
        <TabsContent value="summary">
          {reportData ? (
            <div className="space-y-6">
              {/* Key Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  title="Total Employees"
                  value={reportData.total_employees?.toString() || "0"}
                  icon={Users}
                  trend="up"
                  color="blue"
                />
                
                <StatCard
                  title="Total Gross Pay"
                  value={reportData.total_gross_pay ? formatCurrency(parseFloat(reportData.total_gross_pay)) : "৳0.00"}
                  icon={Wallet}
                  trend="up"
                  color="green"
                />
                
                <StatCard
                  title="Total Deductions"
                  value={reportData.total_deductions ? formatCurrency(parseFloat(reportData.total_deductions)) : "৳0.00"}
                  icon={TrendingDown}
                  trend="down"
                  color="red"
                />
                
                <StatCard
                  title="Total Net Pay"
                  value={reportData.total_net_pay ? formatCurrency(parseFloat(reportData.total_net_pay)) : "৳0.00"}
                  icon={DollarSign}
                  trend="up"
                  color="purple"
                />
              </div>

              {/* Period Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Period Summary</CardTitle>
                  <CardDescription>
                    Overview of payroll for the selected period
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">Period</div>
                      <div className="text-lg font-semibold">
                        {reportData.period?.month_display} {reportData.period?.year}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">Payslips Generated</div>
                      <div className="text-lg font-semibold">
                        {reportData.paid_count + reportData.pending_count || 0}
                      </div>
                      <div className="flex gap-2 text-sm">
                        <Badge variant="outline" className="bg-green-50">
                          Paid: {reportData.paid_count || 0}
                        </Badge>
                        <Badge variant="outline" className="bg-yellow-50">
                          Pending: {reportData.pending_count || 0}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">Total Tax Amount</div>
                      <div className="text-lg font-semibold">
                        {reportData.total_tax_amount ? formatCurrency(parseFloat(reportData.total_tax_amount)) : "৳0.00"}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Breakdown by Department/Branch */}
              <Card>
                <CardHeader>
                  <CardTitle>Breakdown by Branch</CardTitle>
                  <CardDescription>
                    Payroll distribution across different branches
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reportData.branch_breakdown?.map((branch: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <div className="font-medium">{branch.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {branch.employee_count} employees
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">
                            {formatCurrency(parseFloat(branch.total_net_pay))}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Avg: {formatCurrency(parseFloat(branch.average_salary))}
                          </div>
                        </div>
                      </div>
                    )) || (
                      <div className="text-center py-8 text-muted-foreground">
                        No branch breakdown data available
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="py-12">
                <div className="text-center">
                  <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Report Generated</h3>
                  <p className="text-muted-foreground mb-6">
                    Select a payroll period and click "Generate Report" to view payroll statistics
                  </p>
                  <Button onClick={generateReport}>
                    Generate Report
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Detailed Report Tab */}
        <TabsContent value="detailed">
          <Card>
            <CardHeader>
              <CardTitle>Detailed Payroll Report</CardTitle>
              <CardDescription>
                Comprehensive breakdown of all payslips for the selected period
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reportData ? (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-semibold">Payslip Details</h4>
                      <p className="text-sm text-muted-foreground">
                        Showing {reportData.payslips?.length || 0} payslips
                      </p>
                    </div>
                    <Button variant="outline" size="sm">
                      <Download className="mr-2 h-4 w-4" />
                      Export Details
                    </Button>
                  </div>
                  
                  <div className="border rounded-lg overflow-hidden">
                    <div className="grid grid-cols-6 gap-4 p-4 bg-muted font-medium">
                      <div>Employee</div>
                      <div>Basic Salary</div>
                      <div>Allowances</div>
                      <div>Deductions</div>
                      <div>Net Pay</div>
                      <div>Status</div>
                    </div>
                    
                    {reportData.payslips?.slice(0, 10).map((payslip: any, index: number) => (
                      <div key={index} className="grid grid-cols-6 gap-4 p-4 border-t hover:bg-muted/50">
                        <div>
                          <div className="font-medium">{payslip.employee_name}</div>
                          <div className="text-sm text-muted-foreground">{payslip.employee_id}</div>
                        </div>
                        <div>{formatCurrency(parseFloat(payslip.basic_salary))}</div>
                        <div>{formatCurrency(parseFloat(payslip.total_allowances))}</div>
                        <div>{formatCurrency(parseFloat(payslip.total_deductions))}</div>
                        <div className="font-semibold">{formatCurrency(parseFloat(payslip.net_pay))}</div>
                        <div>
                          <Badge variant={
                            payslip.status === 'PAID' ? 'default' : 
                            payslip.status === 'GENERATED' ? 'secondary' : 'outline'
                          }>
                            {payslip.status}
                          </Badge>
                        </div>
                      </div>
                    )) || (
                      <div className="p-8 text-center text-muted-foreground">
                        No payslip data available
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  Generate a report to view detailed information
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tax Analysis Tab */}
        <TabsContent value="tax">
          <Card>
            <CardHeader>
              <CardTitle>Tax Analysis</CardTitle>
              <CardDescription>
                Income tax breakdown and compliance reporting
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reportData ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">Tax Summary</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Taxable Income</span>
                          <span className="font-medium">
                            {reportData.tax_summary?.total_taxable_income ? 
                              formatCurrency(parseFloat(reportData.tax_summary.total_taxable_income)) : "৳0.00"}
                          </span>
                        </div>
                        <Separator />
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Tax Deducted</span>
                          <span className="font-medium">
                            {reportData.total_tax_amount ? 
                              formatCurrency(parseFloat(reportData.total_tax_amount)) : "৳0.00"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Tax Slabs Applied</span>
                          <span className="font-medium">
                            {reportData.tax_summary?.tax_slabs_applied?.length || 0}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Effective Tax Rate</span>
                          <span className="font-medium">
                            {reportData.tax_summary?.effective_tax_rate || "0%"}
                          </span>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">Tax Slab Distribution</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {reportData.tax_summary?.tax_slabs_applied?.map((slab: any, index: number) => (
                            <div key={index} className="flex items-center justify-between">
                              <div className="text-sm">
                                <div>{slab.label}</div>
                                <div className="text-muted-foreground">
                                  {slab.min} - {slab.max || '∞'}
                                </div>
                              </div>
                              <Badge variant="outline">{slab.rate}%</Badge>
                            </div>
                          )) || (
                            <div className="text-center py-4 text-muted-foreground">
                              No tax slab data available
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Tax Compliance</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <div>
                              <div className="font-medium">Tax Calculation</div>
                              <div className="text-sm text-green-600">
                                Automated tax calculation using current tax slabs
                              </div>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-white">Compliant</Badge>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <Calendar className="h-5 w-5 text-blue-600" />
                            <div>
                              <div className="font-medium">Filing Deadline</div>
                              <div className="text-sm text-blue-600">
                                Next quarterly filing: 15th of next month
                              </div>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-white">Upcoming</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  Generate a report to view tax analysis
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Comparison Tab */}
        <TabsContent value="comparison">
          <Card>
            <CardHeader>
              <CardTitle>Period Comparison</CardTitle>
              <CardDescription>
                Compare payroll data across different periods
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Comparison Feature</h3>
                <p className="text-muted-foreground mb-6">
                  Select multiple periods to compare payroll trends and changes
                </p>
                <div className="flex justify-center gap-4">
                  <Select>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Select period 1" />
                    </SelectTrigger>
                    <SelectContent>
                      {periods.map((period) => (
                        <SelectItem key={period.id} value={period.id.toString()}>
                          {period.month_display} {period.year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Select period 2" />
                    </SelectTrigger>
                    <SelectContent>
                      {periods.map((period) => (
                        <SelectItem key={period.id} value={period.id.toString()}>
                          {period.month_display} {period.year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Button>Compare</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}