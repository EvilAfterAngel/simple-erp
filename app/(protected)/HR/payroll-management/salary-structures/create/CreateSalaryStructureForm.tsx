"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

// UI
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

// Icons
import { Loader2, Plus, Trash2, Calculator, Clock, User, Search, X } from "lucide-react";

// UI Components for Search
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// Actions & Types
import * as T from "../../types/payroll-types";
import { 
  createSalaryStructure, 
  getAllowances, 
  getDeductions, 
  getEmployeeDetails,
  getActiveEmployees 
} from "../../actions/payroll-actions";
import { formatCurrency } from "@/lib/utils/utils";

interface FormProps {
  employees: T.MinimalUser[];
  allowances: T.Allowance[];
  deductions: T.Deduction[];
}

interface FormErrors {
  employee?: string;
  basicSalary?: string;
  workingDaysPerMonth?: string;
  hoursPerDay?: string;
  overtimeMultiplier?: string;
  overtimeRate?: string;
  bonusPercentage?: string;
  bonusMonths?: string;
  allowances?: string;
  deductions?: string;
}

export function CreateSalaryStructureForm({ employees: initialEmployees, allowances, deductions }: FormProps) {
  const router = useRouter();
  const { can } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searching, setSearching] = useState(false);
  
  // Employee search states
  const [searchQuery, setSearchQuery] = useState("");
  const [employees, setEmployees] = useState<T.Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<T.Employee[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<T.Employee | null>(null);
  
  // Form state
  const [employeeId, setEmployeeId] = useState<string>("");
  const [basicSalary, setBasicSalary] = useState<string>("");
  
  // New overtime configuration fields
  const [workingDaysPerMonth, setWorkingDaysPerMonth] = useState<string>("26");
  const [hoursPerDay, setHoursPerDay] = useState<string>("8.00");
  const [overtimeMultiplier, setOvertimeMultiplier] = useState<string>("1.50");
  const [overtimeRate, setOvertimeRate] = useState<string>(""); // Optional - leave empty for auto-calculation
  
  // Bonus fields
  const [bonusPercentage, setBonusPercentage] = useState<string>("100.00");
  const [bonusMonths, setBonusMonths] = useState<string>("6,10");
  
  // Arrays
  const [formAllowances, setFormAllowances] = useState<any[]>([]);
  const [formDeductions, setFormDeductions] = useState<any[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  
  // Calculated rates
  const [calculatedRates, setCalculatedRates] = useState({
    hourlyRate: "0.00",
    calculatedOvertimeRate: "0.00",
    isAutoCalculated: true,
  });

  // Get department name as string
  const getDepartmentName = (department: T.Department | string | null | undefined): string => {
    if (!department) return "";
    if (typeof department === "string") return department;
    return department.department_name || "";
  };

  // Load employees for search
  const loadEmployees = async () => {
    try {
      setSearching(true);
      const employeeList = await getActiveEmployees();
      // Ensure email is always a string
      const safeEmployeeList = employeeList.map(emp => ({
        ...emp,
        email: emp.email || "",
      }));
      setEmployees(safeEmployeeList);
      setFilteredEmployees(safeEmployeeList);
    } catch (error) {
      console.error("Failed to load employees:", error);
      toast.error("Failed to load employees");
    } finally {
      setSearching(false);
    }
  };

  // Initialize with default employees if provided, otherwise load
  useEffect(() => {
    if (initialEmployees && initialEmployees.length > 0) {
      const convertedEmployees = initialEmployees.map(emp => ({
        ...emp,
        email: emp.email || "",
        department: undefined,
        designation: undefined,
      }));
      setEmployees(convertedEmployees);
      setFilteredEmployees(convertedEmployees);
    } else {
      loadEmployees();
    }
  }, [initialEmployees]);

  // Filter employees based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredEmployees(employees);
      return;
    }
    
    const query = searchQuery.toLowerCase();
    const filtered = employees.filter(emp => {
      const searchText = `
        ${emp.emp_id || ""}
        ${emp.full_name || ""}
        ${emp.email || ""}
        ${getDepartmentName(emp.department)}
        ${emp.designation || ""}
      `.toLowerCase();
      
      return searchText.includes(query);
    });
    
    setFilteredEmployees(filtered);
  }, [searchQuery, employees]);

  // Calculate rates whenever relevant fields change
  useEffect(() => {
    const calculateRates = () => {
      const basicSalaryNum = parseFloat(basicSalary) || 0;
      const workingDaysNum = parseInt(workingDaysPerMonth) || 26;
      const hoursPerDayNum = parseFloat(hoursPerDay) || 8;
      const overtimeMultiplierNum = parseFloat(overtimeMultiplier) || 1.5;
      
      if (basicSalaryNum > 0 && workingDaysNum > 0 && hoursPerDayNum > 0) {
        const totalMonthlyHours = workingDaysNum * hoursPerDayNum;
        const hourlyRate = basicSalaryNum / totalMonthlyHours;
        const calculatedOvertimeRate = hourlyRate * overtimeMultiplierNum;
        
        setCalculatedRates({
          hourlyRate: hourlyRate.toFixed(2),
          calculatedOvertimeRate: calculatedOvertimeRate.toFixed(2),
          isAutoCalculated: !overtimeRate || overtimeRate.trim() === "",
        });
        
        // Auto-fill overtime rate if empty and we have a calculation
        if (!overtimeRate && calculatedOvertimeRate > 0) {
          setOvertimeRate(calculatedOvertimeRate.toFixed(2));
        }
      }
    };
    
    calculateRates();
  }, [basicSalary, workingDaysPerMonth, hoursPerDay, overtimeMultiplier, overtimeRate]);

  // Initialize allowances with standard defaults
  useEffect(() => {
    if (allowances.length > 0 && formAllowances.length === 0) {
      const initialAllowances = [];
      
      // House Rent Allowance (HRA) - typically 50% of basic salary
      const hraAllowance = allowances.find(a => 
        a.name.toLowerCase().includes('house rent') || 
        a.name.toLowerCase().includes('hra')
      );
      if (hraAllowance) {
        initialAllowances.push({
          allowance: hraAllowance.id.toString(),
          allowance_name: hraAllowance.name,
          is_percentage: true,
          value: "50.00",
        });
      }
      
      // Medical Allowance - typically fixed amount
      const medicalAllowance = allowances.find(a => 
        a.name.toLowerCase().includes('medical')
      );
      if (medicalAllowance) {
        initialAllowances.push({
          allowance: medicalAllowance.id.toString(),
          allowance_name: medicalAllowance.name,
          is_percentage: false,
          value: "2000.00",
        });
      }
      
      setFormAllowances(initialAllowances);
    }
  }, [allowances]);

  // Initialize deductions with standard defaults
  useEffect(() => {
    if (deductions.length > 0 && formDeductions.length === 0) {
      const initialDeductions = [];
      
      // Provident Fund (PF) - typically 10% of basic
      const pfDeduction = deductions.find(d => 
        d.name.toLowerCase().includes('provident fund') || 
        d.name.toLowerCase().includes('pf')
      );
      if (pfDeduction) {
        initialDeductions.push({
          deduction: pfDeduction.id.toString(),
          deduction_name: pfDeduction.name,
          is_percentage: true,
          value: "10.00",
        });
      }
      
      setFormDeductions(initialDeductions);
    }
  }, [deductions]);

  // Auto-fill basic salary when employee changes
  useEffect(() => {
    if (selectedEmployee) {
      // Use employee's existing salary if available, otherwise default
      if (!basicSalary && selectedEmployee.basic_salary) {
        setBasicSalary(selectedEmployee.basic_salary);
      } else if (!basicSalary) {
        setBasicSalary("25000.00"); // Default salary
      }
    }
  }, [selectedEmployee, basicSalary]);

  const handleEmployeeSelect = useCallback(async (employee: T.Employee) => {
    setSelectedEmployee(employee);
    setEmployeeId(employee.id.toString());
    setIsSearchOpen(false);
    setSearchQuery("");
    
    toast.success(`Selected employee: ${employee.full_name}`);
  }, []);

  const clearEmployeeSelection = useCallback(() => {
    setSelectedEmployee(null);
    setEmployeeId("");
    setSearchQuery("");
    setBasicSalary("");
  }, []);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    let isValid = true;
    
    // Employee validation
    if (!employeeId || !selectedEmployee) {
      newErrors.employee = "Please select an employee";
      isValid = false;
    }
    
    // Basic salary validation
    const basicSalaryNum = parseFloat(basicSalary);
    if (isNaN(basicSalaryNum) || basicSalaryNum < T.MIN_BASIC_SALARY || basicSalaryNum > T.MAX_BASIC_SALARY) {
      newErrors.basicSalary = `Basic salary must be between ${T.MIN_BASIC_SALARY} and ${T.MAX_BASIC_SALARY}`;
      isValid = false;
    }
    
    // Working days validation
    const workingDaysNum = parseInt(workingDaysPerMonth);
    if (isNaN(workingDaysNum) || workingDaysNum < T.MIN_WORKING_DAYS || workingDaysNum > T.MAX_WORKING_DAYS) {
      newErrors.workingDaysPerMonth = `Working days must be between ${T.MIN_WORKING_DAYS} and ${T.MAX_WORKING_DAYS}`;
      isValid = false;
    }
    
    // Hours per day validation
    const hoursPerDayNum = parseFloat(hoursPerDay);
    if (isNaN(hoursPerDayNum) || hoursPerDayNum < T.MIN_HOURS_PER_DAY || hoursPerDayNum > T.MAX_HOURS_PER_DAY) {
      newErrors.hoursPerDay = `Hours per day must be between ${T.MIN_HOURS_PER_DAY} and ${T.MAX_HOURS_PER_DAY}`;
      isValid = false;
    }
    
    // Overtime multiplier validation
    const overtimeMultiplierNum = parseFloat(overtimeMultiplier);
    if (isNaN(overtimeMultiplierNum) || overtimeMultiplierNum < T.MIN_OVERTIME_MULTIPLIER || overtimeMultiplierNum > T.MAX_OVERTIME_MULTIPLIER) {
      newErrors.overtimeMultiplier = `Overtime multiplier must be between ${T.MIN_OVERTIME_MULTIPLIER} and ${T.MAX_OVERTIME_MULTIPLIER}`;
      isValid = false;
    }
    
    // Overtime rate validation (only if provided)
    if (overtimeRate && overtimeRate.trim() !== "") {
      const overtimeRateNum = parseFloat(overtimeRate);
      if (isNaN(overtimeRateNum) || overtimeRateNum < T.MIN_OVERTIME_RATE || overtimeRateNum > T.MAX_OVERTIME_RATE) {
        newErrors.overtimeRate = `Overtime rate must be between ${T.MIN_OVERTIME_RATE} and ${T.MAX_OVERTIME_RATE}`;
        isValid = false;
      }
    }
    
    // Bonus percentage validation
    const bonusPercentageNum = parseFloat(bonusPercentage);
    if (isNaN(bonusPercentageNum) || bonusPercentageNum < T.MIN_BONUS_PERCENTAGE || bonusPercentageNum > T.MAX_BONUS_PERCENTAGE) {
      newErrors.bonusPercentage = `Bonus percentage must be between ${T.MIN_BONUS_PERCENTAGE} and ${T.MAX_BONUS_PERCENTAGE}`;
      isValid = false;
    }
    
    // Bonus months validation
    const months = bonusMonths.split(',').map(m => parseInt(m.trim()));
    const invalidMonths = months.filter(m => m < 1 || m > 12 || isNaN(m));
    if (invalidMonths.length > 0) {
      newErrors.bonusMonths = "Bonus months must be comma-separated numbers between 1-12";
      isValid = false;
    }
    
    // Allowances validation
    formAllowances.forEach((allowance, index) => {
      const valueNum = parseFloat(allowance.value);
      if (!allowance.allowance || isNaN(valueNum) || valueNum < 0) {
        newErrors.allowances = `Allowance #${index + 1} has invalid values`;
        isValid = false;
      }
    });
    
    // Deductions validation
    formDeductions.forEach((deduction, index) => {
      const valueNum = parseFloat(deduction.value);
      if (!deduction.deduction || isNaN(valueNum) || valueNum < 0) {
        newErrors.deductions = `Deduction #${index + 1} has invalid values`;
        isValid = false;
      }
    });
    
    setErrors(newErrors);
    return isValid;
  };

  const addAllowance = () => {
    setFormAllowances([
      ...formAllowances,
      { allowance: "", is_percentage: false, value: "" }
    ]);
  };

  const addDeduction = () => {
    setFormDeductions([
      ...formDeductions,
      { deduction: "", is_percentage: false, value: "" }
    ]);
  };

  const removeAllowance = (index: number) => {
    setFormAllowances(formAllowances.filter((_, i) => i !== index));
  };

  const removeDeduction = (index: number) => {
    setFormDeductions(formDeductions.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix all validation errors");
      return;
    }
    
    if (!can("add")) {
      toast.error("You don't have permission to create salary structures");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const payload: T.CreateSalaryStructurePayload = {
        employee: parseInt(employeeId),
        basic_salary: basicSalary,
        working_days_per_month: parseInt(workingDaysPerMonth),
        hours_per_day: hoursPerDay,
        overtime_multiplier: overtimeMultiplier,
        overtime_rate: overtimeRate.trim() === "" ? null : overtimeRate,
        bonus_percentage: bonusPercentage,
        bonus_months: bonusMonths,
        allowances: formAllowances.map(allowance => ({
          allowance: parseInt(allowance.allowance),
          is_percentage: allowance.is_percentage,
          value: allowance.value
        })),
        deductions: formDeductions.map(deduction => ({
          deduction: parseInt(deduction.deduction),
          is_percentage: deduction.is_percentage,
          value: deduction.value
        }))
      };
      
      await createSalaryStructure(payload);
      toast.success("Salary structure created successfully!");
      router.push("/HR/payroll-management/salary-structures");
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || "Failed to create salary structure");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Toaster />
      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto">
        {/* Back Button */}
        <Button variant="ghost" asChild className="mb-4">
          <Link href="/HR/payroll-management/salary-structures">
            ← Back to Salary Structures
          </Link>
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Employee Information
            </CardTitle>
            <CardDescription>
              Search for an employee by ID, name, or email
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedEmployee ? (
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{selectedEmployee.full_name}</h3>
                    <p className="text-sm text-muted-foreground">
                      ID: {selectedEmployee.emp_id} • Email: {selectedEmployee.email}
                      {selectedEmployee.department && ` • Department: ${getDepartmentName(selectedEmployee.department)}`}
                      {selectedEmployee.designation && ` • Designation: ${selectedEmployee.designation}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">Selected</Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearEmployeeSelection}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="employee-search">Select Employee *</Label>
                  <Popover open={isSearchOpen} onOpenChange={setIsSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={isSearchOpen}
                        className="w-full justify-between"
                      >
                        {searchQuery ? (
                          <div className="flex items-center gap-2">
                            <Search className="h-4 w-4" />
                            <span className="truncate">{searchQuery}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Search className="h-4 w-4" />
                            Search by ID, name, or email...
                          </div>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                      <Command>
                        <CommandInput
                          placeholder="Search employee by ID, name, email..."
                          value={searchQuery}
                          onValueChange={setSearchQuery}
                          className="h-9"
                        />
                        <CommandList>
                          {searching ? (
                            <div className="flex items-center justify-center py-6">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span className="ml-2">Loading employees...</span>
                            </div>
                          ) : filteredEmployees.length === 0 ? (
                            <CommandEmpty>
                              {searchQuery ? "No employees found" : "No employees available"}
                            </CommandEmpty>
                          ) : (
                            <CommandGroup>
                              {filteredEmployees.map((emp) => (
                                <CommandItem
                                  key={emp.id}
                                  value={`${emp.emp_id} ${emp.full_name} ${emp.email}`}
                                  onSelect={() => handleEmployeeSelect(emp)}
                                  className="cursor-pointer"
                                >
                                  <div className="flex flex-col">
                                    <div className="flex items-center gap-2">
                                      <User className="h-4 w-4" />
                                      <span className="font-medium">{emp.full_name}</span>
                                      <Badge variant="secondary" className="text-xs">
                                        {emp.emp_id}
                                      </Badge>
                                    </div>
                                    <div className="text-xs text-muted-foreground ml-6">
                                      {emp.email}
                                      {emp.department && ` • ${getDepartmentName(emp.department)}`}
                                      {emp.designation && ` • ${emp.designation}`}
                                    </div>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                
                {errors.employee && !selectedEmployee && (
                  <p className="text-sm text-red-500">{errors.employee}</p>
                )}
                
                <div className="text-sm text-muted-foreground">
                  <p>Search tips:</p>
                  <ul className="list-disc pl-5 mt-1 space-y-1">
                    <li>Enter employee ID (e.g., EMP001)</li>
                    <li>Search by full or partial name</li>
                    <li>Search by email address</li>
                    <li>Use department or designation keywords</li>
                  </ul>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Basic Salary Configuration</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="basicSalary">Basic Salary (Monthly) *</Label>
              <Input
                id="basicSalary"
                type="number"
                step="0.01"
                min={T.MIN_BASIC_SALARY}
                max={T.MAX_BASIC_SALARY}
                value={basicSalary}
                onChange={(e) => setBasicSalary(e.target.value)}
                placeholder="e.g., 25000.00"
                disabled={!selectedEmployee}
              />
              {errors.basicSalary && (
                <p className="text-sm text-red-500">{errors.basicSalary}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="workingDaysPerMonth">Working Days per Month *</Label>
              <Input
                id="workingDaysPerMonth"
                type="number"
                min={T.MIN_WORKING_DAYS}
                max={T.MAX_WORKING_DAYS}
                value={workingDaysPerMonth}
                onChange={(e) => setWorkingDaysPerMonth(e.target.value)}
                placeholder="e.g., 26"
              />
              {errors.workingDaysPerMonth && (
                <p className="text-sm text-red-500">{errors.workingDaysPerMonth}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Typically 26 days (6 days/week)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hoursPerDay">Hours per Day *</Label>
              <Input
                id="hoursPerDay"
                type="number"
                step="0.01"
                min={T.MIN_HOURS_PER_DAY}
                max={T.MAX_HOURS_PER_DAY}
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(e.target.value)}
                placeholder="e.g., 8.00"
              />
              {errors.hoursPerDay && (
                <p className="text-sm text-red-500">{errors.hoursPerDay}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Standard working hours per day
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bonusPercentage">Festival Bonus (%) *</Label>
              <Input
                id="bonusPercentage"
                type="number"
                step="0.01"
                min={T.MIN_BONUS_PERCENTAGE}
                max={T.MAX_BONUS_PERCENTAGE}
                value={bonusPercentage}
                onChange={(e) => setBonusPercentage(e.target.value)}
                placeholder="e.g., 100.00"
              />
              {errors.bonusPercentage && (
                <p className="text-sm text-red-500">{errors.bonusPercentage}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="bonusMonths">Bonus Months (1-12, comma-separated)</Label>
              <Input
                id="bonusMonths"
                value={bonusMonths}
                onChange={(e) => setBonusMonths(e.target.value)}
                placeholder="e.g., 6,10 for June and October"
              />
              {errors.bonusMonths && (
                <p className="text-sm text-red-500">{errors.bonusMonths}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Enter month numbers (1=Jan, 12=Dec) when bonus is paid
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Overtime Configuration Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Overtime Configuration
            </CardTitle>
            <CardDescription>
              Configure how overtime is calculated for this employee
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="overtimeMultiplier">Overtime Multiplier *</Label>
                <Input
                  id="overtimeMultiplier"
                  type="number"
                  step="0.01"
                  min={T.MIN_OVERTIME_MULTIPLIER}
                  max={T.MAX_OVERTIME_MULTIPLIER}
                  value={overtimeMultiplier}
                  onChange={(e) => setOvertimeMultiplier(e.target.value)}
                  placeholder="e.g., 1.50"
                />
                {errors.overtimeMultiplier && (
                  <p className="text-sm text-red-500">{errors.overtimeMultiplier}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  1.5 = time-and-a-half, 2.0 = double time
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="overtimeRate">Overtime Rate (Optional)</Label>
                <Input
                  id="overtimeRate"
                  type="number"
                  step="0.01"
                  min={T.MIN_OVERTIME_RATE}
                  max={T.MAX_OVERTIME_RATE}
                  value={overtimeRate}
                  onChange={(e) => setOvertimeRate(e.target.value)}
                  placeholder="Leave empty for auto-calculation"
                />
                {errors.overtimeRate && (
                  <p className="text-sm text-red-500">{errors.overtimeRate}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Leave empty to auto-calculate from basic salary
                </p>
              </div>
            </div>

            {/* Calculated Rates Display */}
            <div className="p-4 bg-muted/50 rounded-lg border">
              <div className="flex items-center gap-2 mb-2">
                <Calculator className="h-4 w-4 text-primary" />
                <h3 className="font-semibold">Calculated Rates</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Hourly Rate</p>
                  <p className="text-lg font-semibold">
                    {formatCurrency(parseFloat(calculatedRates.hourlyRate))}/hour
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">
                    Overtime Rate {calculatedRates.isAutoCalculated && "(Auto-calculated)"}
                  </p>
                  <p className="text-lg font-semibold">
                    {formatCurrency(parseFloat(calculatedRates.isAutoCalculated ? calculatedRates.calculatedOvertimeRate : overtimeRate))}/hour
                  </p>
                </div>
              </div>
              {calculatedRates.isAutoCalculated && (
                <p className="text-xs text-muted-foreground mt-2">
                  Formula: (Basic Salary ÷ (Working Days × Hours Per Day)) × Overtime Multiplier
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Allowances</CardTitle>
                <CardDescription>
                  Additional earnings included in the salary
                </CardDescription>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addAllowance}>
                <Plus className="h-4 w-4 mr-2" />
                Add Allowance
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {errors.allowances && (
              <div className="p-3 bg-red-50 text-red-700 rounded-md">
                {errors.allowances}
              </div>
            )}
            
            {formAllowances.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No allowances added yet. Click "Add Allowance" to add one.
              </div>
            ) : (
              formAllowances.map((item, index) => (
                <div key={index} className="flex items-end gap-4 p-4 border rounded-lg">
                  <div className="flex-1 space-y-2">
                    <Label>Allowance Type</Label>
                    <Select
                      value={item.allowance}
                      onValueChange={(value) => {
                        const newAllowances = [...formAllowances];
                        newAllowances[index].allowance = value;
                        newAllowances[index].allowance_name = 
                          allowances.find(a => a.id.toString() === value)?.name || "";
                        setFormAllowances(newAllowances);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select allowance" />
                      </SelectTrigger>
                      <SelectContent>
                        {allowances.map((allowance) => (
                          <SelectItem key={allowance.id} value={allowance.id.toString()}>
                            {allowance.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`allowance-percentage-${index}`}
                      checked={item.is_percentage}
                      onCheckedChange={(checked) => {
                        const newAllowances = [...formAllowances];
                        newAllowances[index].is_percentage = !!checked;
                        setFormAllowances(newAllowances);
                      }}
                    />
                    <Label htmlFor={`allowance-percentage-${index}`} className="text-sm">
                      Percentage
                    </Label>
                  </div>
                  
                  <div className="flex-1 space-y-2">
                    <Label>Value</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.value}
                      onChange={(e) => {
                        const newAllowances = [...formAllowances];
                        newAllowances[index].value = e.target.value;
                        setFormAllowances(newAllowances);
                      }}
                      placeholder={item.is_percentage ? "e.g., 50.00" : "e.g., 2000.00"}
                    />
                  </div>
                  
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={() => removeAllowance(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Deductions</CardTitle>
                <CardDescription>
                  Amounts deducted from the salary
                </CardDescription>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addDeduction}>
                <Plus className="h-4 w-4 mr-2" />
                Add Deduction
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {errors.deductions && (
              <div className="p-3 bg-red-50 text-red-700 rounded-md">
                {errors.deductions}
              </div>
            )}
            
            {formDeductions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No deductions added yet. Click "Add Deduction" to add one.
              </div>
            ) : (
              formDeductions.map((item, index) => (
                <div key={index} className="flex items-end gap-4 p-4 border rounded-lg">
                  <div className="flex-1 space-y-2">
                    <Label>Deduction Type</Label>
                    <Select
                      value={item.deduction}
                      onValueChange={(value) => {
                        const newDeductions = [...formDeductions];
                        newDeductions[index].deduction = value;
                        newDeductions[index].deduction_name = 
                          deductions.find(d => d.id.toString() === value)?.name || "";
                        setFormDeductions(newDeductions);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select deduction" />
                      </SelectTrigger>
                      <SelectContent>
                        {deductions.map((deduction) => (
                          <SelectItem key={deduction.id} value={deduction.id.toString()}>
                            {deduction.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`deduction-percentage-${index}`}
                      checked={item.is_percentage}
                      onCheckedChange={(checked) => {
                        const newDeductions = [...formDeductions];
                        newDeductions[index].is_percentage = !!checked;
                        setFormDeductions(newDeductions);
                      }}
                    />
                    <Label htmlFor={`deduction-percentage-${index}`} className="text-sm">
                      Percentage
                    </Label>
                  </div>
                  
                  <div className="flex-1 space-y-2">
                    <Label>Value</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.value}
                      onChange={(e) => {
                        const newDeductions = [...formDeductions];
                        newDeductions[index].value = e.target.value;
                        setFormDeductions(newDeductions);
                      }}
                      placeholder={item.is_percentage ? "e.g., 10.00" : "e.g., 1000.00"}
                    />
                  </div>
                  
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={() => removeDeduction(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/HR/payroll-management/salary-structures")}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={isSubmitting || !selectedEmployee}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {selectedEmployee ? "Create Salary Structure" : "Select Employee First"}
          </Button>
        </div>
      </form>
    </>
  );
}