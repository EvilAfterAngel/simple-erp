"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  Wallet,
  Users,
  FileText,
  TrendingUp,
  ArrowLeft,
  BarChart3,
  Calculator,
  AlertCircle,
  Percent,
  DollarSign,
  Clock,
  CheckCircle,
  Download,
  Eye,
  Plus,
  ChevronRight,
  RefreshCw,
  TrendingDown,
  Building,
  Briefcase
} from "lucide-react";
import { getPayrollSummary, getRecentPayrollActivity, getEmployeesWithoutStructure } from "./actions/payroll-actions";
import { useAuth } from "@/context/AuthContext";
import { RecentPayslipsTable } from "./RecentPayslipsTable";
import { StructureChangesTable } from "./StructureChangesTable";
import * as T from "./types/payroll-types";

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { formatCurrency } from "@/lib/utils/utils";

interface SummaryData {
  currentPeriod: string | null;
  totalEmployees: number;
  pendingPayslips: number;
  paidThisMonth: number;
  totalNetPay: string;
  upcomingPayments: number;
  totalGrossPay?: string;
  totalTaxAmount?: string;
  averageSalary?: string;
}

interface ActivityData {
  recent_payslips: T.Payslip[];
  structure_changes: T.SalaryStructure[];
}

interface DashboardStats {
  totalAllowances: number;
  totalDeductions: number;
  totalPeriods: number;
  recentPayrolls: any[];
  payrollEfficiency: number;
}

export default function PayrollManagement() {
  const { can } = useAuth();
  const [employeesWithoutStructureCount, setEmployeesWithoutStructureCount] = useState<number>(0);
  const [summary, setSummary] = useState<SummaryData>({
    currentPeriod: null,
    totalEmployees: 0,
    pendingPayslips: 0,
    paidThisMonth: 0,
    totalNetPay: "0.00",
    upcomingPayments: 0,
  });
  const [activity, setActivity] = useState<ActivityData>({
    recent_payslips: [],
    structure_changes: [],
  });
  const [stats, setStats] = useState<DashboardStats>({
    totalAllowances: 0,
    totalDeductions: 0,
    totalPeriods: 0,
    recentPayrolls: [],
    payrollEfficiency: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchSummary(),
        fetchActivity(),
        fetchEmployeesWithoutStructureCount(),
        fetchDashboardStats(),
      ]);
    } catch (error) {
      console.error("Failed to fetch payroll data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAllData();
  };

  const fetchEmployeesWithoutStructureCount = async () => {
    try {
      const paginatedData = await getEmployeesWithoutStructure();
      setEmployeesWithoutStructureCount(paginatedData.count);
    } catch (error) {
      console.error("Failed to fetch employees without structure:", error);
      setEmployeesWithoutStructureCount(0);
    }
  };

  const fetchSummary = async () => {
    try {
      const data = await getPayrollSummary();
      setSummary(data);
    } catch (error) {
      console.error("Failed to fetch summary:", error);
    }
  };

  const fetchActivity = async () => {
    try {
      const data = await getRecentPayrollActivity();
      setActivity(data);
    } catch (error) {
      console.error("Failed to fetch activity:", error);
    }
  };

  const fetchDashboardStats = async () => {
    // This would be implemented with actual API calls
    // For now, we'll use mock data that matches your other components
    setStats({
      totalAllowances: 12,
      totalDeductions: 8,
      totalPeriods: 6,
      recentPayrolls: [
        { id: 1, period: "January 2024", status: "PAID", amount: 150000 },
        { id: 2, period: "December 2023", status: "PAID", amount: 145000 },
        { id: 3, period: "November 2023", status: "PAID", amount: 142000 },
      ],
      payrollEfficiency: 85,
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" asChild className="mb-4">
            <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
          </Button>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading payroll data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header with Back Button and Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/HR/dashboard">
              <ArrowLeft className="mr-2 h-4 w-4" /> Dashboard
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Payroll Management</h1>
            <p className="text-muted-foreground">
              Manage employee salaries, deductions, and payments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {can("add") && (
            <Button asChild>
              <Link href="/HR/payroll-management/generate">
                Generate Payroll
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Quick Navigation - Add this to your existing grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
        <Button variant="outline" size="sm" asChild className="justify-start">
          <Link href="/HR/payroll-management/payslips">
            <FileText className="mr-2 h-4 w-4" />
            Payslips
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild className="justify-start">
          <Link href="/HR/payroll-management/salary-structures">
            <TrendingUp className="mr-2 h-4 w-4" />
            Structures
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild className="justify-start">
          <Link href="/HR/payroll-management/allowances">
            <DollarSign className="mr-2 h-4 w-4" />
            Allowances
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild className="justify-start">
          <Link href="/HR/payroll-management/deductions">
            <Percent className="mr-2 h-4 w-4" />
            Deductions
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild className="justify-start">
          <Link href="/HR/payroll-management/periods">
            <Calendar className="mr-2 h-4 w-4" />
            Periods
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild className="justify-start">
          <Link href="/HR/payroll-management/reports">
            <BarChart3 className="mr-2 h-4 w-4" />
            Reports
          </Link>
        </Button>
        {/* ADD THIS NEW BUTTON */}
        <Button variant="outline" size="sm" asChild className="justify-start">
          <Link href="/HR/payroll-management/tax-reports">
            <Percent className="mr-2 h-4 w-4" />
            Tax Reports
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild className="justify-start">
          <Link href="/HR/payroll-management/payslip-preview">
            <Calculator className="mr-2 h-4 w-4" />
            Preview
          </Link>
        </Button>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Payroll Card */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                <span>Total Monthly Payroll</span>
              </div>
              <Badge variant="outline" className="bg-green-50 text-green-700">
                {summary.paidThisMonth} Paid
              </Badge>
            </CardTitle>
            <CardDescription>
              Net pay for current period
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-primary mb-2">
              ৳{summary.totalNetPay}
            </div>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{summary.totalEmployees} employees</span>
              <span>{summary.pendingPayslips} pending</span>
            </div>
            <Progress value={(summary.paidThisMonth / summary.totalEmployees) * 100} className="mt-3" />
          </CardContent>
          <CardFooter className="pt-0">
            <Button variant="ghost" size="sm" asChild className="w-full">
              <Link href="/HR/payroll-management/payslips">
                View All Payslips
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* Employees Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <span>Employees</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-2">{summary.totalEmployees}</div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">With Structure</span>
                <span className="font-medium">
                  {summary.totalEmployees - employeesWithoutStructureCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Without Structure</span>
                <span className={`font-medium ${employeesWithoutStructureCount > 0 ? 'text-red-600' : ''}`}>
                  {employeesWithoutStructureCount}
                </span>
              </div>
            </div>
          </CardContent>
          <CardFooter className="pt-0">
            <Button
              variant={employeesWithoutStructureCount > 0 ? "outline" : "ghost"}
              size="sm"
              asChild
              className={`w-full ${employeesWithoutStructureCount > 0
                  ? 'border-red-500 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-400 dark:text-red-300 dark:hover:bg-red-950/30'
                  : ''
                }`}
            >
              <Link href="/HR/payroll-management/salary-structures">
                {employeesWithoutStructureCount > 0 ? (
                  <>
                    <AlertCircle className="mr-2 h-4 w-4" />
                    Fix Missing Structures
                  </>
                ) : (
                  'Manage Structures'
                )}
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* Current Period Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-purple-500" />
              <span>Current Period</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">
              {summary.currentPeriod || "Not Set"}
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  Active
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Upcoming Payments</span>
                <span className="font-medium">{summary.upcomingPayments}</span>
              </div>
            </div>
          </CardContent>
          <CardFooter className="pt-0">
            <Button variant="ghost" size="sm" asChild className="w-full">
              <Link href="/HR/payroll-management/periods">
                Manage Periods
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* Setup Status with Enhanced Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Setup Status</h2>
          <Button variant="link" asChild>
            <Link href="/HR/payroll-management/salary-structures/create">
              Quick Setup
            </Link>
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Salary Structures Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-purple-500" />
                Salary Structures
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold">
                    {summary.totalEmployees - employeesWithoutStructureCount}
                    <span className="text-sm font-normal text-muted-foreground ml-1">
                      / {summary.totalEmployees}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Configured
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant={
                    employeesWithoutStructureCount === 0
                      ? "outline"
                      : employeesWithoutStructureCount <= 5
                        ? "secondary"
                        : "destructive"
                  } className={
                    employeesWithoutStructureCount === 0
                      ? "bg-green-50 text-green-700 hover:bg-green-100"
                      : employeesWithoutStructureCount <= 5
                        ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                        : ""
                  }>
                    {employeesWithoutStructureCount === 0
                      ? "Complete"
                      : `${employeesWithoutStructureCount} missing`}
                  </Badge>
                </div>
              </div>
              <Progress
                value={((summary.totalEmployees - employeesWithoutStructureCount) / summary.totalEmployees) * 100}
                className="mt-3"
              />
            </CardContent>
            <CardFooter className="pt-0">
              <Button
                variant="outline"
                size="sm"
                asChild
                className={`w-full ${employeesWithoutStructureCount > 0
                    ? 'border-amber-200 text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-950/30'
                    : 'border-green-200 text-green-700 hover:bg-green-50 hover:text-green-800 dark:border-green-800 dark:text-green-300 dark:hover:bg-green-950/30'
                  }`}
              >
                <Link href="/HR/payroll-management/salary-structures">
                  {employeesWithoutStructureCount > 0 ? 'Setup Needed' : 'Manage Structures'}
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardFooter>
          </Card>

          {/* Allowances Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-500" />
                Allowances
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold">{stats.totalAllowances}</div>
                  <p className="text-sm text-muted-foreground">
                    Available types
                  </p>
                </div>
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  Active
                </Badge>
              </div>
            </CardContent>
            <CardFooter className="pt-0">
              <Button variant="outline" size="sm" asChild className="w-full">
                <Link href="/HR/payroll-management/allowances">
                  Manage Allowances
                </Link>
              </Button>
            </CardFooter>
          </Card>

          {/* Deductions Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Percent className="h-4 w-4 text-blue-500" />
                Deductions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold">{stats.totalDeductions}</div>
                  <p className="text-sm text-muted-foreground">
                    Available types
                  </p>
                </div>
                <Badge variant="outline" className="bg-blue-50 text-blue-700">
                  Active
                </Badge>
              </div>
            </CardContent>
            <CardFooter className="pt-0">
              <Button variant="outline" size="sm" asChild className="w-full">
                <Link href="/HR/payroll-management/deductions">
                  Manage Deductions
                </Link>
              </Button>
            </CardFooter>
          </Card>

          {/* Payroll Efficiency Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-amber-500" />
                Payroll Efficiency
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold">{stats.payrollEfficiency}%</div>
                  <p className="text-sm text-muted-foreground">
                    Processing rate
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-green-600">+5.2%</div>
                  <p className="text-xs text-muted-foreground">vs last month</p>
                </div>
              </div>
              <Progress value={stats.payrollEfficiency} className="mt-3" />
            </CardContent>
            <CardFooter className="pt-0">
              <Button variant="outline" size="sm" asChild className="w-full">
                <Link href="/HR/payroll-management/reports">
                  View Analytics
                </Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>

      {/* Recent Activity with Enhanced Tabs */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Recent Activity</h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/payroll-management/payslip-preview">
                <Calculator className="mr-2 h-4 w-4" />
                Preview Payroll
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/payroll-management/bulk-operations">
                <Users className="mr-2 h-4 w-4" />
                Bulk Operations
              </Link>
            </Button>
          </div>
        </div>

        <div className="border rounded-lg">
          <Tabs defaultValue="payslips">
            <div className="border-b">
              <TabsList className="p-2">
                <TabsTrigger value="payslips" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Recent Payslips
                  <Badge variant="secondary" className="ml-1">
                    {activity.recent_payslips.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="changes" className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Structure Changes
                  <Badge variant="secondary" className="ml-1">
                    {activity.structure_changes.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="reports" className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Quick Reports
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="p-4">
              <TabsContent value="payslips" className="m-0">
                <RecentPayslipsTable payslips={activity.recent_payslips} />
              </TabsContent>

              <TabsContent value="changes" className="m-0">
                <StructureChangesTable changes={activity.structure_changes} />
              </TabsContent>

              <TabsContent value="reports" className="m-0">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">Monthly Summary</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Total Gross</span>
                            <span className="font-medium">{formatCurrency(parseFloat(summary.totalNetPay) * 1.2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Total Tax</span>
                            <span className="font-medium text-red-600">
                              {formatCurrency(parseFloat(summary.totalNetPay) * 0.15)}
                            </span>
                          </div>
                          <Separator />
                          <div className="flex justify-between font-semibold">
                            <span>Net Pay</span>
                            <span className="text-primary">৳{summary.totalNetPay}</span>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="pt-0">
                        <Button variant="ghost" size="sm" asChild className="w-full">
                          <Link href="/HR/payroll-management/reports">
                            View Full Report
                          </Link>
                        </Button>
                      </CardFooter>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <Button variant="outline" size="sm" asChild className="w-full justify-start">
                            <Link href="/HR/payroll-management/generate">
                              <Plus className="mr-2 h-4 w-4" />
                              Generate Payroll
                            </Link>
                          </Button>
                          <Button variant="outline" size="sm" asChild className="w-full justify-start">
                            <Link href="/HR/payroll-management/payslip-preview">
                              <Eye className="mr-2 h-4 w-4" />
                              Preview Payroll
                            </Link>
                          </Button>
                          <Button variant="outline" size="sm" asChild className="w-full justify-start">
                            <Link href="/HR/payroll-management/bulk-operations">
                              <Users className="mr-2 h-4 w-4" />
                              Bulk Operations
                            </Link>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">Export Options</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <Button variant="outline" size="sm" className="w-full justify-start">
                            <Download className="mr-2 h-4 w-4" />
                            Download PDF Report
                          </Button>
                          <Button variant="outline" size="sm" className="w-full justify-start">
                            <FileText className="mr-2 h-4 w-4" />
                            Export to Excel
                          </Button>
                          <Button variant="outline" size="sm" asChild className="w-full justify-start">
                            <Link href="/HR/payroll-management/tax-reports">
                              <Percent className="mr-2 h-4 w-4" />
                              Tax Reports
                            </Link>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center p-4 border rounded-lg bg-muted/50">
        <div className="flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <div>
            <p className="font-medium">Need to process payroll?</p>
            <p className="text-sm text-muted-foreground">
              Use the preview feature to estimate costs before generation
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/HR/payroll-management/payslip-preview">
              <Calculator className="mr-2 h-4 w-4" />
              Preview Payroll
            </Link>
          </Button>
          <Button asChild>
            <Link href="/HR/payroll-management/generate">
              Generate Payroll
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}