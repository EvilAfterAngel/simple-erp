// app/(protected)/Accounts/features/reports/pages/HRReportsPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, subDays, isAfter, parseISO } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertCircle, ArrowLeft, RefreshCw, DollarSign, Clock, BarChart3, Download } from "lucide-react";

// Types
import { PayrollSummaryReport, AttendanceSummaryReport, EmployeeCommissionSummaryReport } from "../../types/account-types";

// Actions
import { getPayrollSummary, getAttendanceSummary, getEmployeeCommissionSummary } from "../../actions/account-actions";
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";
import { getEmployees } from "@/app/(protected)/HR/actions/HRactions";
import { getPayrollPeriods } from "@/app/(protected)/HR/payroll-management/actions/payroll-actions";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

export default function HRReportsPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [payrollReport, setPayrollReport] = useState<PayrollSummaryReport | null>(null);
    const [attendanceReport, setAttendanceReport] = useState<AttendanceSummaryReport | null>(null);
    const [commissionReport, setCommissionReport] = useState<EmployeeCommissionSummaryReport | null>(null);
    const [branches, setBranches] = useState<any[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [payrollPeriods, setPayrollPeriods] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingFilters, setIsLoadingFilters] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<string>("attendance");
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), "yyyy-MM-dd"));
    const [endDate, setEndDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
    const [selectedBranch, setSelectedBranch] = useState<string>("all");
    const [selectedEmployee, setSelectedEmployee] = useState<string>("all");
    const [selectedPayrollPeriod, setSelectedPayrollPeriod] = useState<string>("");

    const canView = can("view_report");

    // Fetch filter data
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingFilters(true);
            try {
                const [branchesData, employeesData, periodsData] = await Promise.all([
                    getAllBranches(),
                    getEmployees(),
                    getPayrollPeriods(new URLSearchParams({ page_size: "100" })),
                ]);
                setBranches(Array.isArray(branchesData) ? branchesData : []);
                setEmployees(Array.isArray(employeesData) ? employeesData : []);
                const fetchedPeriods = periodsData && "results" in periodsData ? periodsData.results : Array.isArray(periodsData) ? periodsData : [];
                setPayrollPeriods(fetchedPeriods);
                if (fetchedPeriods.length > 0) {
                    setSelectedPayrollPeriod(String(fetchedPeriods[0].id));
                }
            } catch (err) {
                setError("Failed to load filter data");
            } finally {
                setIsLoadingFilters(false);
            }
        };
        fetchFilterData();
    }, []);

    const validateInputs = () => {
        if (activeTab === "payroll" && !selectedPayrollPeriod) {
            setFilterError("You must select a payroll period");
            return false;
        }
        if (activeTab !== "payroll") {
            if (!startDate || !endDate) {
                setFilterError("Both start and end dates are required for attendance/commission reports");
                return false;
            }
            if (isAfter(parseISO(startDate), parseISO(endDate))) {
                setFilterError("Start date cannot be after end date");
                return false;
            }
        }
        setFilterError(null);
        return true;
    };

    const handleGenerateReport = useCallback(async () => {
        if (!validateInputs()) return;
        if (!canView) {
            setError("You don't have permission to view this report");
            return;
        }

        setIsLoading(true);
        setError(null);
        setPayrollReport(null);
        setAttendanceReport(null);
        setCommissionReport(null);

        const branchId = selectedBranch !== "all" ? parseInt(selectedBranch) : undefined;
        const employeeId = selectedEmployee !== "all" ? parseInt(selectedEmployee) : undefined;
        const periodId = selectedPayrollPeriod ? parseInt(selectedPayrollPeriod) : 1;

        try {
            const promises = [];

            if (activeTab === "payroll") {
                promises.push(
                    getPayrollSummary(periodId)
                        .then((result) => ({ type: "payroll" as const, result }))
                        .catch((error) => ({ type: "payroll" as const, result: { error: error.message } }))
                );
            } else if (activeTab === "attendance") {
                promises.push(
                    getAttendanceSummary({ start_date: startDate, end_date: endDate, employee_id: employeeId, branch_id: branchId })
                        .then((result) => ({ type: "attendance" as const, result }))
                        .catch((error) => ({ type: "attendance" as const, result: { error: error.message } }))
                );
            } else if (activeTab === "commission") {
                promises.push(
                    getEmployeeCommissionSummary({ start_date: startDate, end_date: endDate, employee_id: employeeId })
                        .then((result) => ({ type: "commission" as const, result }))
                        .catch((error) => ({ type: "commission" as const, result: { error: error.message } }))
                );
            }

            const results = await Promise.all(promises);

            results.forEach(({ type, result }) => {
                if (result && !("error" in result)) {
                    if (type === "payroll") setPayrollReport(result);
                    else if (type === "attendance") setAttendanceReport(result);
                    else if (type === "commission") setCommissionReport(result);
                } else if (result && "error" in result) {
                    console.warn(`Skipping ${type} due to error:`, result.error);
                }
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate reports");
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedBranch, selectedEmployee, selectedPayrollPeriod, activeTab, canView]);

    useEffect(() => {
        if (!isLoadingFilters && canView) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingFilters, canView]);

    const handleExport = () => {
        toast.info("Export functionality coming soon");
    };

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

    if (isLoadingFilters) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">HR & Payroll Reports</h2>
                    <p className="text-muted-foreground text-sm">Analyze payroll costs, employee attendance, and commission payouts</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleExport} disabled={!payrollReport && !attendanceReport && !commissionReport}>
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                </div>
            </div>

            {/* Filter Card */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>Report Filters</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                        {activeTab === "payroll" && (
                            <div className="col-span-1">
                                <label className="text-sm font-medium block mb-2">Payroll Period</label>
                                <Select value={selectedPayrollPeriod} onValueChange={setSelectedPayrollPeriod} disabled={isLoading}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select Period" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {payrollPeriods.map((period) => (
                                            <SelectItem key={period.id} value={String(period.id)}>
                                                {format(new Date(period.year, period.month - 1, 1), "MMM yyyy")}
                                                {period.is_locked ? " (Locked)" : " (Open)"}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        {(activeTab === "attendance" || activeTab === "commission") && (
                            <>
                                <div className="col-span-1">
                                    <label className="text-sm font-medium block mb-2">Start Date</label>
                                    <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                                </div>
                                <div className="col-span-1">
                                    <label className="text-sm font-medium block mb-2">End Date</label>
                                    <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                                </div>
                            </>
                        )}

                        <div className="col-span-1">
                            <label className="text-sm font-medium block mb-2">Employee (Optional)</label>
                            <Select value={selectedEmployee} onValueChange={setSelectedEmployee} disabled={isLoading}>
                                <SelectTrigger>
                                    <SelectValue placeholder="All Employees" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Employees</SelectItem>
                                    {employees.map((employee) => (
                                        <SelectItem key={employee.id} value={String(employee.id)}>
                                            {employee.first_name} {employee.last_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {activeTab === "attendance" && (
                            <div className="col-span-1">
                                <label className="text-sm font-medium block mb-2">Branch (Attendance Only)</label>
                                <Select value={selectedBranch} onValueChange={setSelectedBranch} disabled={isLoading}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Branches" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Branches</SelectItem>
                                        {branches.map((branch) => (
                                            <SelectItem key={branch.id} value={String(branch.id)}>
                                                {branch.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div>
                            <Button onClick={handleGenerateReport} disabled={isLoading}>
                                <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                                {isLoading ? "Loading..." : "Generate"}
                            </Button>
                        </div>
                    </div>
                    {filterError && (
                        <Alert variant="destructive" className="mt-4">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{filterError}</AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>

            {/* Tab Navigation */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                    <TabsTrigger value="attendance" className="flex items-center gap-2">
                        <Clock className="h-4 w-4" /> Attendance
                    </TabsTrigger>
                    <TabsTrigger value="payroll" className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" /> Payroll Summary
                    </TabsTrigger>
                    <TabsTrigger value="commission" className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" /> Commission
                    </TabsTrigger>
                </TabsList>

                {isLoading && (
                    <div className="text-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                        <p className="mt-2">Generating report...</p>
                    </div>
                )}

                {error && !isLoading && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Attendance Tab */}
                <TabsContent value="attendance">
                    {attendanceReport ? (
                        <AttendanceSummaryComponent report={attendanceReport} />
                    ) : (
                        !isLoading && <Alert>No attendance data found for the selected filters.</Alert>
                    )}
                </TabsContent>

                {/* Payroll Tab */}
                <TabsContent value="payroll">
                    {payrollReport ? (
                        <PayrollSummaryComponent report={payrollReport} />
                    ) : (
                        !isLoading && <Alert>Select a period to generate the Payroll Summary.</Alert>
                    )}
                </TabsContent>

                {/* Commission Tab */}
                <TabsContent value="commission">
                    {commissionReport ? (
                        <CommissionSummaryComponent report={commissionReport} />
                    ) : (
                        !isLoading && <Alert>No commission data found for the selected filters.</Alert>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}

// Attendance Summary Component
function AttendanceSummaryComponent({ report }: { report: AttendanceSummaryReport }) {
    const totalDays = report.present_days + report.absent_days + report.leave_days;
    const presentRate = totalDays > 0 ? (report.present_days / totalDays) * 100 : 0;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    Attendance & Hours Summary
                </CardTitle>
                <CardDescription>
                    Summary of employee attendance between {report.start_date} and {report.end_date}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Hours Worked</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{report.total_hours_worked.toFixed(1)} hrs</div>
                            <p className="text-xs text-muted-foreground">Overtime: {report.total_overtime_hours.toFixed(1)} hrs</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-green-50/50 dark:bg-green-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Present Days</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-700 dark:text-green-400">{report.present_days}</div>
                            <p className="text-xs text-muted-foreground">{presentRate.toFixed(1)}% Present Rate</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-red-50/50 dark:bg-red-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Absent Days</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-red-700 dark:text-red-400">{report.absent_days}</div>
                            <p className="text-xs text-muted-foreground">{report.late_days} Days Late</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Leave Days</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{report.leave_days}</div>
                            <p className="text-xs text-muted-foreground">Approved leave taken</p>
                        </CardContent>
                    </Card>
                </div>
            </CardContent>
        </Card>
    );
}

// Payroll Summary Component
function PayrollSummaryComponent({ report }: { report: PayrollSummaryReport }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-primary" />
                    Payroll Summary (Period ID: {report.period_id})
                </CardTitle>
                <CardDescription>Aggregate financial data for the paid payroll period</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="bg-green-50/50 dark:bg-green-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Net Pay</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-700 dark:text-green-400">{formatCurrency(report.total_net_pay)}</div>
                            <p className="text-xs text-muted-foreground">{report.employee_count} Employees Paid</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Gross Earnings</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatCurrency(report.total_gross_earnings)}</div>
                            <p className="text-xs text-muted-foreground">Before deductions</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-red-50/50 dark:bg-red-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Deductions</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-red-700 dark:text-red-400">{formatCurrency(report.total_deductions)}</div>
                            <p className="text-xs text-muted-foreground">Tax, benefits, etc.</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Bonus & Overtime</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-xl font-bold">{formatCurrency(report.total_bonus_paid + report.total_overtime_paid)}</div>
                            <p className="text-xs text-muted-foreground">Bonus: {formatCurrency(report.total_bonus_paid)}</p>
                        </CardContent>
                    </Card>
                </div>
            </CardContent>
        </Card>
    );
}

// Commission Summary Component
function CommissionSummaryComponent({ report }: { report: EmployeeCommissionSummaryReport }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Employee Commission Summary ({report.commission_rate_applied * 100}%)
                </CardTitle>
                <CardDescription>Commission generated by sales staff based on gross profit</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader className="bg-secondary/50">
                        <TableRow>
                            <TableHead>Employee</TableHead>
                            <TableHead className="text-right">Total Sales</TableHead>
                            <TableHead className="text-right">Gross Profit</TableHead>
                            <TableHead className="text-right">Calculated Commission</TableHead>
                            <TableHead>Rate</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {report.details.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                    No commissionable sales recorded for this period.
                                </TableCell>
                            </TableRow>
                        ) : (
                            report.details.map((item) => (
                                <TableRow key={item.employee_id}>
                                    <TableCell className="font-medium">{item.employee_name}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.total_sales_generated)}</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(item.gross_profit_generated)}</TableCell>
                                    <TableCell className="text-right text-green-600 font-bold">{formatCurrency(item.calculated_commission)}</TableCell>
                                    <TableCell>{(report.commission_rate_applied * 100).toFixed(2)}%</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}