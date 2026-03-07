"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components - ADD Slider IMPORT
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";

// Icons
import {
  Loader2, Calculator, Users, Calendar, DollarSign, Percent,
  Clock, TrendingUp, TrendingDown, Download, Eye, Plus,
  Minus, FileText, CheckCircle, AlertCircle, RefreshCw
} from "lucide-react";

// Server Actions
import { 
  generatePayroll, 
  getActiveEmployees, 
  getPayrollPeriods, 
  getSalaryStructures 
} from "../actions/payroll-actions";
import { formatCurrency } from "@/lib/utils/utils";

// Types
import * as T from "../types/payroll-types";
import { calculatePayrollPreview } from "../actions/payroll-calculations";

// Helper function to convert Employee to MinimalUser
const convertToMinimalUser = (employee: T.Employee): T.MinimalUser => {
  return {
    id: employee.id,
    emp_id: employee.emp_id || "",
    email: employee.email || "", // Ensure email is never undefined
    full_name: employee.full_name,
    is_active: employee.is_active,
    basic_salary: employee.basic_salary,
  };
};

interface PreviewResult {
  employee: T.MinimalUser;
  period: T.PayrollPeriod;
  basicSalary: number;
  allowances: T.PayslipComponent[];
  deductions: T.PayslipComponent[];
  overtimePay: number;
  bonus: number;
  incomeTax: number;
  unpaidLeaveDeduction: number;
  shortageDeduction: number;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  presentDays: number;
  unpaidLeaveDays: number;
  overtimeHours: number;
  shortageHours: number;
  daysInMonth: number;
  hourlyRate: number;
  overtimeRate: number;
}

export default function PayslipPreviewPage() {
  const router = useRouter();
  const { can } = useAuth();
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [employees, setEmployees] = useState<T.Employee[]>([]);
  const [periods, setPeriods] = useState<T.PayrollPeriod[]>([]);
  const [salaryStructures, setSalaryStructures] = useState<Record<number, T.SalaryStructure>>({});
  
  // Form state
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);
  const [previewResults, setPreviewResults] = useState<PreviewResult[]>([]);
  
  // Adjustment values
  const [adjustments, setAdjustments] = useState<Record<number, {
    overtimeHours: number;
    presentDays: number;
    unpaidLeaveDays: number;
  }>>({});

  // Load initial data
  useEffect(() => {
    if (!can("view")) {
      toast.error("You don't have permission to preview payroll");
      router.push("/HR/payroll-management");
      return;
    }
    
    loadInitialData();
  }, [can, router]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [employeesData, periodsData] = await Promise.all([
        getActiveEmployees(),
        getPayrollPeriods(),
      ]);
      
      setEmployees(employeesData);
      setPeriods(periodsData.results);
      
      // Load salary structures for all employees
      const structures: Record<number, T.SalaryStructure> = {};
      for (const employee of employeesData) {
        try {
          const structure = await getSalaryStructures(new URLSearchParams({
            employee: employee.id.toString(),
            page_size: "1"
          }));
          if (structure.results.length > 0) {
            structures[employee.id] = structure.results[0];
          }
        } catch (error) {
          console.error(`Failed to load structure for employee ${employee.id}:`, error);
        }
      }
      setSalaryStructures(structures);
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePreview = async () => {
    if (!selectedPeriod || selectedEmployees.length === 0) {
      toast.error("Please select a period and at least one employee");
      return;
    }

    setLoading(true);
    try {
      const [month, year] = selectedPeriod.split("-").map(Number);
      const period = periods.find(p => p.month === month && p.year === year);
      
      if (!period) {
        toast.error("Selected period not found");
        return;
      }

      const results: PreviewResult[] = [];
      const newAdjustments: Record<number, any> = {};

      for (const employeeId of selectedEmployees) {
        const employee = employees.find(e => e.id === employeeId);
        const structure = salaryStructures[employeeId];

        if (!employee || !structure) {
          toast.warning(`No salary structure found for ${employee?.full_name || 'employee'}`);
          continue;
        }

        // Convert employee to MinimalUser with safe email
        const minimalUser = convertToMinimalUser(employee);

        // Use default values or adjustments
        const employeeAdjustments = adjustments[employeeId] || {
          overtimeHours: 0,
          presentDays: 22, // Default 22 working days
          unpaidLeaveDays: 0,
        };

        const preview = calculatePayrollPreview(
          minimalUser, // Use converted minimalUser instead of employee
          period,
          structure,
          {
            presentDays: employeeAdjustments.presentDays,
            unpaidLeaveDays: employeeAdjustments.unpaidLeaveDays,
            overtimeHours: employeeAdjustments.overtimeHours,
          }
        );

        results.push(preview);
        newAdjustments[employeeId] = employeeAdjustments;
      }

      setPreviewResults(results);
      setAdjustments(newAdjustments);
      toast.success(`Generated preview for ${results.length} employee(s)`);
    } catch (error) {
      console.error("Preview generation error:", error);
      toast.error("Failed to generate preview");
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustmentChange = (employeeId: number, field: string, value: number) => {
    setAdjustments(prev => ({
      ...prev,
      [employeeId]: {
        ...(prev[employeeId] || { overtimeHours: 0, presentDays: 22, unpaidLeaveDays: 0 }),
        [field]: value,
      }
    }));
  };

  // Alternative number input handler (if you don't want to use Slider)
  const handleNumberInputChange = (employeeId: number, field: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    handleAdjustmentChange(employeeId, field, numValue);
  };

  const handleGenerateActualPayroll = async () => {
    if (previewResults.length === 0) {
      toast.error("No preview data available");
      return;
    }

    setGenerating(true);
    try {
      const [month, year] = selectedPeriod.split("-").map(Number);
      const employeeIds = previewResults.map(r => r.employee.id);

      const result = await generatePayroll({
        year,
        month,
        employee_ids: employeeIds,
      });

      toast.success(`Generated ${result.success.length} payslips successfully`);
      
      if (result.failed.length > 0) {
        toast.warning(`${result.failed.length} payslips failed to generate`);
      }

      // Navigate to payslips page
      router.push("/HR/payroll-management/payslips");
    } catch (error) {
      toast.error("Failed to generate payroll");
    } finally {
      setGenerating(false);
    }
  };

  const calculateTotal = (field: keyof PreviewResult) => {
    return previewResults.reduce((sum, result) => sum + (result[field] as number), 0);
  };

  // Function to re-calculate preview for all employees
  const handleRecalculateAll = () => {
    handleGeneratePreview();
  };

  if (loading && previewResults.length === 0) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
            <p className="mt-4 text-muted-foreground">Loading payroll preview...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <Toaster />
      
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Payroll Preview</h1>
            <p className="text-muted-foreground">
              Estimate and preview payroll calculations before generation
            </p>
          </div>
          
          <Button
            variant="outline"
            onClick={() => router.push("/HR/payroll-management/generate")}
          >
            <Eye className="mr-2 h-4 w-4" />
            Quick Generate
          </Button>
        </div>

        {/* Configuration Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              Payroll Configuration
            </CardTitle>
            <CardDescription>
              Select period and employees to preview payroll calculations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payroll Period</Label>
                <Select 
                  value={selectedPeriod} 
                  onValueChange={setSelectedPeriod}
                  disabled={loading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent>
                    {periods.map((period) => (
                      <SelectItem 
                        key={period.id} 
                        value={`${period.month}-${period.year}`}
                      >
                        {T.MONTH_NAMES[period.month - 1]} {period.year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Employees</Label>
                <Select
                  value=""
                  onValueChange={(value) => {
                    const id = parseInt(value);
                    if (!selectedEmployees.includes(id)) {
                      setSelectedEmployees([...selectedEmployees, id]);
                    }
                  }}
                  disabled={loading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Add employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees
                      .filter(emp => !selectedEmployees.includes(emp.id))
                      .map((employee) => (
                        <SelectItem key={employee.id} value={employee.id.toString()}>
                          {employee.full_name} ({employee.emp_id})
                        </SelectItem>
                      ))
                    }
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Selected Employees */}
            {selectedEmployees.length > 0 && (
              <div className="space-y-2">
                <Label>Selected Employees ({selectedEmployees.length})</Label>
                <div className="flex flex-wrap gap-2">
                  {selectedEmployees.map((employeeId) => {
                    const employee = employees.find(e => e.id === employeeId);
                    return (
                      <Badge 
                        key={employeeId} 
                        variant="secondary"
                        className="flex items-center gap-1"
                      >
                        {employee?.full_name || `ID: ${employeeId}`}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEmployees(selectedEmployees.filter(id => id !== employeeId));
                            const newAdjustments = { ...adjustments };
                            delete newAdjustments[employeeId];
                            setAdjustments(newAdjustments);
                          }}
                          className="ml-1 hover:text-red-500"
                        >
                          ×
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button
              onClick={handleGeneratePreview}
              disabled={!selectedPeriod || selectedEmployees.length === 0 || loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Preview...
                </>
              ) : (
                <>
                  <Calculator className="mr-2 h-4 w-4" />
                  Generate Preview
                </>
              )}
            </Button>
          </CardFooter>
        </Card>

        {/* Preview Results */}
        {previewResults.length > 0 && (
          <>
            {/* Summary Card */}
            <Card>
              <CardHeader>
                <CardTitle>Payroll Summary</CardTitle>
                <CardDescription>
                  Overview of total payroll costs for selected employees
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Total Gross</p>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCurrency(calculateTotal("grossEarnings"))}
                    </p>
                  </div>
                  
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Total Deductions</p>
                    <p className="text-2xl font-bold text-red-600">
                      {formatCurrency(calculateTotal("totalDeductions"))}
                    </p>
                  </div>
                  
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Total Net Pay</p>
                    <p className="text-2xl font-bold text-primary">
                      {formatCurrency(calculateTotal("netPay"))}
                    </p>
                  </div>
                  
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Average per Employee</p>
                    <p className="text-xl font-semibold">
                      {formatCurrency(calculateTotal("netPay") / previewResults.length)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Individual Employee Previews */}
            <Tabs defaultValue="list">
              <TabsList>
                <TabsTrigger value="list">List View</TabsTrigger>
                <TabsTrigger value="detailed">Detailed View</TabsTrigger>
                <TabsTrigger value="adjustments">Adjustments</TabsTrigger>
              </TabsList>

              {/* List View */}
              <TabsContent value="list" className="space-y-4">
                {previewResults.map((result, index) => (
                  <Card key={result.employee.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold">{result.employee.full_name}</h3>
                          <p className="text-sm text-muted-foreground">
                            ID: {result.employee.emp_id} • {result.presentDays} days present
                          </p>
                        </div>
                        
                        <div className="text-right">
                          <p className="text-lg font-bold">{formatCurrency(result.netPay)}</p>
                          <p className="text-sm text-muted-foreground">
                            Gross: {formatCurrency(result.grossEarnings)}
                          </p>
                        </div>
                      </div>
                      
                      <div className="mt-4 grid grid-cols-4 gap-2 text-sm">
                        <div>
                          <p className="text-muted-foreground">Basic</p>
                          <p>{formatCurrency(result.basicSalary)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Allowances</p>
                          <p className="text-green-600">{formatCurrency(result.allowances.reduce((sum, a) => sum + a.amount, 0))}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Deductions</p>
                          <p className="text-red-600">{formatCurrency(result.deductions.reduce((sum, d) => sum + d.amount, 0))}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Overtime</p>
                          <p>{formatCurrency(result.overtimePay)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Detailed View */}
              <TabsContent value="detailed" className="space-y-4">
                {previewResults.map((result) => (
                  <Card key={result.employee.id}>
                    <CardHeader>
                      <CardTitle>{result.employee.full_name}</CardTitle>
                      <CardDescription>
                        Detailed breakdown for {T.MONTH_NAMES[result.period.month - 1]} {result.period.year}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Earnings Section */}
                      <div className="space-y-2">
                        <h4 className="font-semibold text-green-700">Earnings</h4>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>Basic Salary</span>
                            <span>{formatCurrency(result.basicSalary)}</span>
                          </div>
                          
                          {result.allowances.map((allowance, idx) => (
                            <div key={idx} className="flex justify-between pl-4">
                              <span className="text-sm">{allowance.name}</span>
                              <span className="text-sm text-green-600">+ {formatCurrency(allowance.amount)}</span>
                            </div>
                          ))}
                          
                          {result.overtimePay > 0 && (
                            <div className="flex justify-between">
                              <span>Overtime Pay ({result.overtimeHours} hours)</span>
                              <span className="text-green-600">+ {formatCurrency(result.overtimePay)}</span>
                            </div>
                          )}
                          
                          {result.bonus > 0 && (
                            <div className="flex justify-between">
                              <span>Festival Bonus</span>
                              <span className="text-green-600">+ {formatCurrency(result.bonus)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Deductions Section */}
                      <div className="space-y-2">
                        <h4 className="font-semibold text-red-700">Deductions</h4>
                        <div className="space-y-1">
                          {result.deductions.map((deduction, idx) => (
                            <div key={idx} className="flex justify-between">
                              <span className="text-sm">{deduction.name}</span>
                              <span className="text-sm text-red-600">- {formatCurrency(deduction.amount)}</span>
                            </div>
                          ))}
                          
                          {result.incomeTax > 0 && (
                            <div className="flex justify-between">
                              <span>Income Tax</span>
                              <span className="text-red-600">- {formatCurrency(result.incomeTax)}</span>
                            </div>
                          )}
                          
                          {result.unpaidLeaveDeduction > 0 && (
                            <div className="flex justify-between">
                              <span>Unpaid Leave ({result.unpaidLeaveDays} days)</span>
                              <span className="text-red-600">- {formatCurrency(result.unpaidLeaveDeduction)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <Separator />

                      {/* Totals */}
                      <div className="space-y-2">
                        <div className="flex justify-between font-semibold">
                          <span>Gross Earnings</span>
                          <span>{formatCurrency(result.grossEarnings)}</span>
                        </div>
                        <div className="flex justify-between font-semibold">
                          <span>Total Deductions</span>
                          <span className="text-red-600">{formatCurrency(result.totalDeductions)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-bold text-primary">
                          <span>Net Pay</span>
                          <span>{formatCurrency(result.netPay)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Adjustments View */}
              <TabsContent value="adjustments" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Adjust Calculations</CardTitle>
                    <CardDescription>
                      Fine-tune attendance and overtime before final generation
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {previewResults.map((result) => (
                      <div key={result.employee.id} className="space-y-4 p-4 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-semibold">{result.employee.full_name}</h4>
                            <p className="text-sm text-muted-foreground">
                              Current Net: {formatCurrency(result.netPay)}
                            </p>
                          </div>
                          <Badge variant="outline">
                            {result.presentDays} / {result.daysInMonth} days
                          </Badge>
                        </div>

                        <div className="space-y-4">
                          {/* Present Days Adjustment - USING INPUT instead of Slider */}
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <Label htmlFor={`present-${result.employee.id}`}>
                                Present Days ({result.daysInMonth} total)
                              </Label>
                              <span className="font-medium">
                                {adjustments[result.employee.id]?.presentDays || result.presentDays}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Input
                                id={`present-${result.employee.id}`}
                                type="number"
                                min={0}
                                max={result.daysInMonth}
                                step={1}
                                value={adjustments[result.employee.id]?.presentDays || result.presentDays}
                                onChange={(e) => handleNumberInputChange(result.employee.id, "presentDays", e.target.value)}
                                className="w-24"
                              />
                              <span className="text-sm text-muted-foreground">days</span>
                            </div>
                          </div>

                          {/* Overtime Hours Adjustment - USING INPUT instead of Slider */}
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <Label htmlFor={`overtime-${result.employee.id}`}>
                                Overtime Hours (Rate: {formatCurrency(result.overtimeRate)}/hr)
                              </Label>
                              <span className="font-medium">
                                {adjustments[result.employee.id]?.overtimeHours || result.overtimeHours}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Input
                                id={`overtime-${result.employee.id}`}
                                type="number"
                                min={0}
                                max={50}
                                step={0.5}
                                value={adjustments[result.employee.id]?.overtimeHours || result.overtimeHours}
                                onChange={(e) => handleNumberInputChange(result.employee.id, "overtimeHours", e.target.value)}
                                className="w-24"
                              />
                              <span className="text-sm text-muted-foreground">hours</span>
                            </div>
                          </div>

                          {/* Unpaid Leave Adjustment - USING INPUT instead of Slider */}
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <Label htmlFor={`unpaid-${result.employee.id}`}>
                                Unpaid Leave Days
                              </Label>
                              <span className="font-medium">
                                {adjustments[result.employee.id]?.unpaidLeaveDays || result.unpaidLeaveDays}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Input
                                id={`unpaid-${result.employee.id}`}
                                type="number"
                                min={0}
                                max={result.daysInMonth}
                                step={1}
                                value={adjustments[result.employee.id]?.unpaidLeaveDays || result.unpaidLeaveDays}
                                onChange={(e) => handleNumberInputChange(result.employee.id, "unpaidLeaveDays", e.target.value)}
                                className="w-24"
                              />
                              <span className="text-sm text-muted-foreground">days</span>
                            </div>
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleGeneratePreview()}
                          className="w-full"
                        >
                          <RefreshCw className="mr-2 h-4 w-4" />
                          Recalculate for this employee
                        </Button>
                      </div>
                    ))}
                    
                    {/* Recalculate All Button */}
                    <div className="pt-4">
                      <Button
                        onClick={handleRecalculateAll}
                        className="w-full"
                      >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Recalculate All with Adjustments
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setPreviewResults([]);
                  setSelectedEmployees([]);
                  setAdjustments({});
                }}
              >
                Start Over
              </Button>
              
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  // Export to Excel functionality
                  toast.info("Export feature coming soon!");
                }}
              >
                <Download className="mr-2 h-4 w-4" />
                Export Preview
              </Button>
              
              <Button
                onClick={handleGenerateActualPayroll}
                disabled={generating || previewResults.length === 0}
                className="flex-1"
              >
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Generate Payroll ({previewResults.length} employees)
                  </>
                )}
              </Button>
            </div>
          </>
        )}

        {/* Empty State */}
        {previewResults.length === 0 && !loading && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Calculator className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Preview Generated</h3>
                <p className="text-muted-foreground mb-6">
                  Select a payroll period and employees, then click "Generate Preview" to estimate payroll costs
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Button 
                    variant="outline"
                    onClick={() => router.push("/HR/payroll-management/salary-structures")}
                  >
                    <Eye className="mr-2 h-4 w-4" />
                    View Salary Structures
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => router.push("/HR/payroll-management/periods")}
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    Manage Periods
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}