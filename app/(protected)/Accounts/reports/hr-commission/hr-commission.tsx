// app/(protected)/Reports/HRPayroll/hr-commission.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Calendar, Users, Briefcase, DollarSign, AlertCircle, ArrowLeft, RefreshCw, Clock, BarChart3, Download } from 'lucide-react';
import { format, subDays, isAfter, parseISO } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils/utils';

// Import permission components
import { useAuth } from '@/context/AuthContext';
import { Can } from '@/components/Can';

import { 
    getPayrollSummary, 
    getAttendanceSummary, 
    getEmployeeCommissionSummary 
} from "@/app/(protected)/Accounts/reports/actions/actions";
import { PayrollSummaryReport, AttendanceSummaryReport, EmployeeCommissionSummaryReport, EmployeeCommissionDetail } from '@/app/(protected)/Accounts/reports/types/Types';
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { getEmployees } from '@/app/(protected)/HR/EmployeeSchedule/actions/EmployeeScheduleAction';
import { Employee } from '@/app/(protected)/HR/EmployeeSchedule/types/EmployeeScheduleTypes';
import { getPayrollPeriods } from '@/app/(protected)/HR/payroll-management/actions/payroll-actions';
import { PayrollPeriod } from '@/app/(protected)/HR/payroll-management/types/payroll-types';

// ===================================================================
// 1. Payroll Summary Component
// ===================================================================
const PayrollSummary = ({ report }: { report: PayrollSummaryReport }) => {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-primary" />
                        Payroll Summary (Period ID: {report.period_id})
                    </CardTitle>
                    <CardDescription>Aggregate financial data for the paid payroll period.</CardDescription>
                </div>
                <Can perform="export_payroll_report">
                    <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Export
                    </Button>
                </Can>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="bg-green-50/50 dark:bg-green-950/20">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Net Pay</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                                {formatCurrency(report.total_net_pay)}
                            </div>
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
                            <div className="text-2xl font-bold text-red-700 dark:text-red-400">
                                {formatCurrency(report.total_deductions)}
                            </div>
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
};

// ===================================================================
// 2. Attendance Summary Component
// ===================================================================
const AttendanceSummary = ({ report }: { report: AttendanceSummaryReport }) => {
    const totalDays = report.present_days + report.absent_days + report.leave_days;
    const presentRate = totalDays > 0 ? (report.present_days / totalDays) * 100 : 0;
    
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5 text-primary" />
                        Attendance & Hours Summary
                    </CardTitle>
                    <CardDescription>Summary of employee attendance between {report.start_date} and {report.end_date}.</CardDescription>
                </div>
                <Can perform="export_attendance_report">
                    <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Export
                    </Button>
                </Can>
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
};

// ===================================================================
// 3. Employee Commission Component
// ===================================================================
const EmployeeCommissionSummary = ({ report }: { report: EmployeeCommissionSummaryReport }) => {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        Employee Commission Summary ({report.commission_rate_applied * 100}%)
                    </CardTitle>
                    <CardDescription>Commission generated by sales staff based on gross profit.</CardDescription>
                </div>
                <Can perform="export_commission_report">
                    <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Export
                    </Button>
                </Can>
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
                            report.details.map((item: EmployeeCommissionDetail) => (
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
};

// ===================================================================
// Type guard functions
// ===================================================================
function isPayrollReport(report: any): report is PayrollSummaryReport {
    return report && 'total_net_pay' in report && 'employee_count' in report;
}

function isAttendanceReport(report: any): report is AttendanceSummaryReport {
    return report && 'total_hours_worked' in report && 'present_days' in report;
}

function isCommissionReport(report: any): report is EmployeeCommissionSummaryReport {
    return report && 'commission_rate_applied' in report && 'details' in report;
}

// ===================================================================
// MAIN PAGE COMPONENT
// ===================================================================
export default function HRPayrollReportsPage() {
    const { can, loading: authLoading } = useAuth();
    
    // Permission checks using Django codenames
    const canViewHRReports = can('view_hr_payroll_reports');
    const canViewPayroll = can('view_payroll_report');
    const canViewAttendance = can('view_attendance_report');
    const canViewCommission = can('view_commission_report');
    
    // State for report data
    const [payrollReport, setPayrollReport] = useState<PayrollSummaryReport | null>(null);
    const [attendanceReport, setAttendanceReport] = useState<AttendanceSummaryReport | null>(null);
    const [commissionReport, setCommissionReport] = useState<EmployeeCommissionSummaryReport | null>(null);

    // Filter data lists
    const [branches, setBranches] = useState<Branch[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [payrollPeriods, setPayrollPeriods] = useState<PayrollPeriod[]>([]);
    
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingFilters, setIsLoadingFilters] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);

    // Filter states
    const [activeTab, setActiveTab] = useState<string>(() => {
        // Set default tab based on permissions
        if (canViewAttendance) return 'attendance';
        if (canViewPayroll) return 'payroll';
        if (canViewCommission) return 'commission';
        return 'attendance';
    });
    
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [selectedBranch, setSelectedBranch] = useState<string>('all');
    const [selectedEmployee, setSelectedEmployee] = useState<string>('all');
    const [selectedPayrollPeriod, setSelectedPayrollPeriod] = useState<string>('');

    // Handle authentication loading state
    if (authLoading) {
        return (
            <div className="container mx-auto py-6 space-y-6">
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <p className="mt-2 text-foreground/80">Loading...</p>
                </div>
            </div>
        );
    }

    // Handle access denied - check if user can view any HR reports
    if (!canViewHRReports) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh]">
                <AlertCircle className="h-12 w-12 text-destructive mb-4" />
                <h1 className="text-xl font-bold">Access Denied</h1>
                <p className="text-muted-foreground">You do not have permission to view HR & Payroll reports.</p>
                <Button variant="outline" className="mt-4" asChild>
                    <Link href="/Accounts/reports">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Reports
                    </Link>
                </Button>
            </div>
        );
    }

    // Fetch filter data (Branches and Employees)
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingFilters(true);
            try {
                const [branchesData, employeesData, periodsData] = await Promise.all([
                    getAllBranches(),
                    getEmployees(),
                    // Fix: Create URLSearchParams properly
                    getPayrollPeriods(new URLSearchParams({ page_size: '100' }))
                ]);
                
                setBranches(Array.isArray(branchesData) ? branchesData : []);
                setEmployees(Array.isArray(employeesData) ? employeesData : []);
                
                // Handle periodsData based on its structure
                const fetchedPeriods = periodsData && 'results' in periodsData 
                    ? periodsData.results 
                    : Array.isArray(periodsData) ? periodsData : [];
                    
                setPayrollPeriods(fetchedPeriods);

                // Set default selected period to the most recent one if it exists
                if (fetchedPeriods.length > 0) {
                    setSelectedPayrollPeriod(String(fetchedPeriods[0].id));
                }

            } catch (err) {
                console.error('Failed to load filter data:', err);
                setError('Failed to load filter data. Please refresh the page.');
            } finally {
                setIsLoadingFilters(false);
            }
        };
        fetchFilterData();
    }, []);

    // Validation Logic
    const validateInputs = () => {
        if (activeTab === 'payroll' && !selectedPayrollPeriod) {
            setFilterError("You must select a payroll period.");
            return false;
        }

        if (activeTab !== 'payroll') {
            if (!startDate || !endDate) {
                setFilterError("Both start and end dates are required for attendance/commission reports.");
                return false;
            }
            const start = parseISO(startDate);
            const end = parseISO(endDate);
            if (isAfter(start, end)) {
                setFilterError("Start date cannot be after end date.");
                return false;
            }
        }
        
        setFilterError(null);
        return true;
    };

    // Main function to generate reports
    const handleGenerateReport = useCallback(async () => {
        if (!validateInputs()) {
            return;
        }

        setIsLoading(true);
        setError(null);
        
        const branchId = selectedBranch !== 'all' ? parseInt(selectedBranch) : undefined;
        const employeeId = selectedEmployee !== 'all' ? parseInt(selectedEmployee) : undefined;
        const periodId = selectedPayrollPeriod ? parseInt(selectedPayrollPeriod) : 1; 
        
        try {
            const dateFilters = { start_date: startDate, end_date: endDate };
            
            const promises = [];
            
            // Only fetch reports the user has permission to view
            if (canViewPayroll) {
                promises.push(
                    getPayrollSummary(periodId)
                        .then(result => ({ type: 'payroll' as const, result }))
                        .catch(error => ({ type: 'payroll' as const, result: { error: error.message } }))
                );
            }
            
            if (canViewAttendance) {
                promises.push(
                    getAttendanceSummary({ ...dateFilters, employee_id: employeeId, branch_id: branchId })
                        .then(result => ({ type: 'attendance' as const, result }))
                        .catch(error => ({ type: 'attendance' as const, result: { error: error.message } }))
                );
            }
            
            if (canViewCommission) {
                promises.push(
                    getEmployeeCommissionSummary({ ...dateFilters, employee_id: employeeId })
                        .then(result => ({ type: 'commission' as const, result }))
                        .catch(error => ({ type: 'commission' as const, result: { error: error.message } }))
                );
            }

            const results = await Promise.all(promises);

            // Reset states
            setPayrollReport(null);
            setAttendanceReport(null);
            setCommissionReport(null);

            // Process results with proper type checking
            results.forEach(({ type, result }) => {
                if (result && !('error' in result)) {
                    // Use type guards to safely assign
                    if (type === 'payroll' && isPayrollReport(result)) {
                        setPayrollReport(result);
                    } else if (type === 'attendance' && isAttendanceReport(result)) {
                        setAttendanceReport(result);
                    } else if (type === 'commission' && isCommissionReport(result)) {
                        setCommissionReport(result);
                    }
                } else if (result && 'error' in result) {
                    console.warn(`Skipping ${type} due to error:`, result.error);
                }
            });

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
            setError(`Failed to generate reports: ${errorMessage}`);
            setPayrollReport(null);
            setAttendanceReport(null);
            setCommissionReport(null);
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedBranch, selectedEmployee, selectedPayrollPeriod, canViewPayroll, canViewAttendance, canViewCommission]);
    
    // Initial load and filter change trigger
    useEffect(() => {
        if (!isLoadingFilters) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingFilters]);

    const handleQuickDateRange = (days: number) => {
        setEndDate(format(new Date(), 'yyyy-MM-dd'));
        setStartDate(format(subDays(new Date(), days), 'yyyy-MM-dd'));
    };
    
    if (isLoadingFilters) {
        return (
            <div className="container mx-auto py-6 space-y-6">
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <p className="mt-2 text-foreground/80">Loading HR system data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 space-y-6">
            
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">HR & Payroll Reports</h1>
                    <p className="text-muted-foreground mt-2">
                        Analyze payroll costs, employee attendance, and commission payouts.
                    </p>
                </div>
                <Button variant="outline" size="sm" asChild>
                    <Link href="/Accounts/reports">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Reports
                    </Link>
                </Button>
            </div>

            {/* Filter Bar */}
            <Card>
                <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                        
                        {/* Payroll Period Filter - Only show if user has permission */}
                        {canViewPayroll && (
                            <div className="col-span-1">
                                <label className="text-sm font-medium block mb-2">Payroll Period (Summary)</label>
                                <Select 
                                    value={selectedPayrollPeriod} 
                                    onValueChange={setSelectedPayrollPeriod}
                                    disabled={isLoading || payrollPeriods.length === 0}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select Period" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {payrollPeriods.map((period) => (
                                            <SelectItem key={period.id} value={String(period.id)}>
                                                {format(new Date(period.year, period.month - 1, 1), 'MMM yyyy')}
                                                {period.is_locked ? ' (Locked)' : ' (Open)'}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        
                        {/* Employee Filter */}
                        <div className="col-span-1">
                            <label className="text-sm font-medium block mb-2">Employee (Optional)</label>
                            <Select 
                                value={selectedEmployee} 
                                onValueChange={setSelectedEmployee}
                                disabled={isLoading}
                            >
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
                        
                        {/* Branch Filter - Only show if user has attendance permission */}
                        {canViewAttendance && (
                            <div className="col-span-1">
                                <label className="text-sm font-medium block mb-2">Branch (Attendance Only)</label>
                                <Select 
                                    value={selectedBranch} 
                                    onValueChange={setSelectedBranch}
                                    disabled={isLoading}
                                >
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

                        {/* Date Range - Show if user has attendance or commission permission */}
                        {(canViewAttendance || canViewCommission) && (
                            <div className="col-span-2">
                                <label className="text-sm font-medium block mb-2">Date Range (Attendance/Commission)</label>
                                <div className="flex gap-2">
                                    <Input 
                                        type="date" 
                                        value={startDate} 
                                        onChange={(e) => setStartDate(e.target.value)} 
                                        disabled={isLoading}
                                    />
                                    <span className="self-center">to</span>
                                    <Input 
                                        type="date" 
                                        value={endDate} 
                                        onChange={(e) => setEndDate(e.target.value)} 
                                        disabled={isLoading}
                                    />
                                    <Button 
                                        variant="outline" 
                                        size="icon" 
                                        onClick={() => handleQuickDateRange(30)}
                                        disabled={isLoading}
                                    >
                                        <Calendar className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}

                        {/* Action Button */}
                        <div className="col-span-5 md:col-span-1 md:col-start-5">
                            <Button
                                onClick={handleGenerateReport}
                                disabled={isLoading}
                                className="w-full min-w-[150px]"
                            >
                                {isLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                )}
                                {isLoading ? 'Loading...' : 'Generate Reports'}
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

            {/* Main Tabs - Only show tabs user has permission for */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid grid-cols-3 mb-4">
                    {canViewPayroll && (
                        <TabsTrigger value="payroll" className="flex items-center">
                            <DollarSign className="h-4 w-4 mr-2" />
                            Payroll Summary
                        </TabsTrigger>
                    )}
                    {canViewAttendance && (
                        <TabsTrigger value="attendance" className="flex items-center">
                            <Clock className="h-4 w-4 mr-2" />
                            Attendance
                        </TabsTrigger>
                    )}
                    {canViewCommission && (
                        <TabsTrigger value="commission" className="flex items-center">
                            <BarChart3 className="h-4 w-4 mr-2" />
                            Commission
                        </TabsTrigger>
                    )}
                </TabsList>

                {/* Loading / Error Overlay */}
                {isLoading && (
                    <div className="text-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                        <p className="mt-2 text-muted-foreground">Generating HR/Payroll data...</p>
                    </div>
                )}
                
                {error && !isLoading && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Tab Content */}
                {!isLoading && !error && (
                    <>
                        {canViewPayroll && (
                            <TabsContent value="payroll">
                                {payrollReport ? (
                                    <PayrollSummary report={payrollReport} />
                                ) : (
                                    <Alert>
                                        <AlertDescription>Select a period to generate the Payroll Summary.</AlertDescription>
                                    </Alert>
                                )}
                            </TabsContent>
                        )}

                        {canViewAttendance && (
                            <TabsContent value="attendance">
                                {attendanceReport ? (
                                    <AttendanceSummary report={attendanceReport} />
                                ) : (
                                    <Alert>
                                        <AlertDescription>No attendance data found for the selected filters.</AlertDescription>
                                    </Alert>
                                )}
                            </TabsContent>
                        )}

                        {canViewCommission && (
                            <TabsContent value="commission">
                                {commissionReport ? (
                                    <EmployeeCommissionSummary report={commissionReport} />
                                ) : (
                                    <Alert>
                                        <AlertDescription>No commission data found for the selected filters.</AlertDescription>
                                    </Alert>
                                )}
                            </TabsContent>
                        )}
                    </>
                )}
            </Tabs>
        </div>
    );
}