"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { AlertCircle,ArrowLeft,Calculator,Clock,DollarSign,Loader2,Plus,Trash2,User,Search,X} from "lucide-react";

// Forms
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

// Server Actions
import {createSalaryStructure,getAllowances,getDeductions,getEmployeeDetails,getActiveEmployees} from "../actions/payroll-actions";
import { formatCurrency } from "@/lib/utils/utils";

// UI Components for Search
import { Command,CommandEmpty,CommandGroup,CommandInput,CommandItem,CommandList,} from "@/components/ui/command";
import { Popover,PopoverContent,PopoverTrigger,} from "@/components/ui/popover";

// Import types
import * as T from "../types/payroll-types";

// Validation Schema
const salaryStructureSchema = z.object({
  employee: z.string().min(1, "Employee is required"),
  basic_salary: z.string().min(1, "Basic salary is required")
    .refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, "Must be a positive number"),
  
  // Overtime Configuration
  working_days_per_month: z.string()
    .refine(val => !isNaN(parseInt(val)) && parseInt(val) >= 1 && parseInt(val) <= 31, 
      "Must be between 1 and 31"),
  hours_per_day: z.string()
    .refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 
      "Must be a positive number"),
  overtime_multiplier: z.string()
    .refine(val => !isNaN(parseFloat(val)) && parseFloat(val) >= 1, 
      "Must be 1 or greater"),
  overtime_rate: z.string().optional()
    .refine(val => !val || (!isNaN(parseFloat(val)) && parseFloat(val) > 0), 
      "Must be a positive number if provided"),
  
  // Bonus Configuration
  bonus_percentage: z.string()
    .refine(val => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, 
      "Must be 0 or greater"),
  bonus_months: z.string().optional(),
  
  // Allowances & Deductions
  allowances: z.array(z.object({
    allowance: z.string().min(1, "Allowance type is required"),
    is_percentage: z.boolean(),
    value: z.string().refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 
      "Must be a positive number"),
  })),
  deductions: z.array(z.object({
    deduction: z.string().min(1, "Deduction type is required"),
    is_percentage: z.boolean(),
    value: z.string().refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 
      "Must be a positive number"),
  })),
});

type SalaryStructureFormData = z.infer<typeof salaryStructureSchema>;


interface EmployeeDetails {
  id: number;
  full_name: string;
  emp_id: string;
  email: string;
  department?: string;
  designation?: string;
}

// Helper function to convert Employee to EmployeeDetails
const convertToEmployeeDetails = (emp: T.Employee): EmployeeDetails => {
  // Helper to get department name
  const getDepartmentName = (department: T.Department | string | null | undefined): string => {
    if (!department) return "";
    if (typeof department === "string") return department;
    return department.department_name || "";
  };

  return {
    id: emp.id,
    full_name: emp.full_name,
    emp_id: emp.emp_id || "",
    email: emp.email || "",
    department: getDepartmentName(emp.department),
    designation: emp.designation || ""
  };
};

export default function CreateSalaryStructurePage() {
  const { can } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const employeeId = searchParams.get("employee_id");
  
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [allowanceTypes, setAllowanceTypes] = useState<T.Allowance[]>([]);
  const [deductionTypes, setDeductionTypes] = useState<T.Deduction[]>([]);
  const [employee, setEmployee] = useState<EmployeeDetails | null>(null);
  const [calculatedRates, setCalculatedRates] = useState({
    hourlyRate: "0.00",
    overtimeRate: "0.00",
    isAutoCalculated: true,
  });
  
  // Employee search states
  const [searchQuery, setSearchQuery] = useState("");
  const [employees, setEmployees] = useState<EmployeeDetails[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<EmployeeDetails[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SalaryStructureFormData>({
    resolver: zodResolver(salaryStructureSchema),
    defaultValues: {
      employee: employeeId || "",
      basic_salary: "",
      working_days_per_month: "26",
      hours_per_day: "8.00",
      overtime_multiplier: "1.50",
      overtime_rate: "",
      bonus_percentage: "100.00",
      bonus_months: "6,10",
      allowances: [],
      deductions: [],
    },
  });
  
  // Watch values for real-time calculations
  const watchedValues = watch();
  
  // Calculate rates whenever relevant fields change
  useEffect(() => {
    const calculateRates = () => {
      const basicSalary = parseFloat(watchedValues.basic_salary) || 0;
      const workingDays = parseInt(watchedValues.working_days_per_month) || 26;
      const hoursPerDay = parseFloat(watchedValues.hours_per_day) || 8;
      const overtimeMultiplier = parseFloat(watchedValues.overtime_multiplier) || 1.5;
      
      if (basicSalary > 0 && workingDays > 0 && hoursPerDay > 0) {
        const totalMonthlyHours = workingDays * hoursPerDay;
        const hourlyRate = basicSalary / totalMonthlyHours;
        const calculatedOvertimeRate = hourlyRate * overtimeMultiplier;
        
        setCalculatedRates({
          hourlyRate: hourlyRate.toFixed(2),
          overtimeRate: calculatedOvertimeRate.toFixed(2),
          isAutoCalculated: !watchedValues.overtime_rate,
        });
      }
    };
    
    calculateRates();
  }, [
    watchedValues.basic_salary,
    watchedValues.working_days_per_month,
    watchedValues.hours_per_day,
    watchedValues.overtime_multiplier,
    watchedValues.overtime_rate,
  ]);
  
  // Load data on mount
  useEffect(() => {
  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load allowance and deduction types
      const [allowances, deductions] = await Promise.all([
        getAllowances(),
        getDeductions(),
      ]);

      // Extract the data from paginated responses - FIX HERE
      setAllowanceTypes(allowances.results); // Changed from .data to .results
      setDeductionTypes(deductions.results); // Changed from .data to .results
      
      // Load employee details if employee_id is provided
      if (employeeId) {
        try {
          const employeeData = await getEmployeeDetails(parseInt(employeeId));
          // Use the conversion function
          const convertedEmployee = convertToEmployeeDetails(employeeData);
          setEmployee(convertedEmployee);
          setValue("employee", employeeId.toString());
        } catch (error) {
          console.error("Failed to load employee details:", error);
          toast.error("Failed to load employee details");
        }
      } else {
        // Load all active employees for search
        await loadEmployees();
      }
    } catch (error) {
      console.error("Failed to load form data:", error);
      toast.error("Failed to load form data");
    } finally {
      setLoading(false);
    }
  };
  
  loadData();
}, [employeeId, setValue]);
  
  // Load employees for search
  const loadEmployees = async () => {
    try {
      setSearching(true);
      const employeeList = await getActiveEmployees();
      // Use the conversion function
      const convertedEmployees = employeeList.map(convertToEmployeeDetails);
      setEmployees(convertedEmployees);
      setFilteredEmployees(convertedEmployees);
    } catch (error) {
      console.error("Failed to load employees:", error);
      toast.error("Failed to load employees");
    } finally {
      setSearching(false);
    }
  };
  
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
        ${emp.department || ""}
        ${emp.designation || ""}
      `.toLowerCase();
      
      return searchText.includes(query);
    });
    
    setFilteredEmployees(filtered);
  }, [searchQuery, employees]);
  
  const handleEmployeeSelect = useCallback(async (selectedEmployee: EmployeeDetails) => {
    setEmployee(selectedEmployee);
    setValue("employee", selectedEmployee.id.toString());
    setIsSearchOpen(false);
    setSearchQuery("");
    
    toast.success(`Selected employee: ${selectedEmployee.full_name}`);
  }, [setValue]);
  
  const clearEmployeeSelection = useCallback(() => {
    setEmployee(null);
    setValue("employee", "");
    setSearchQuery("");
  }, [setValue]);
  
  const addAllowance = () => {
    if (allowanceTypes.length === 0) return;
    
    const currentAllowances = watch("allowances");
    setValue("allowances", [
      ...currentAllowances,
      {
        allowance: allowanceTypes[0].id.toString(),
        is_percentage: false,
        value: "0",
      },
    ]);
  };
  
  const removeAllowance = (index: number) => {
    const currentAllowances = watch("allowances");
    setValue("allowances", currentAllowances.filter((_, i) => i !== index));
  };
  
  const addDeduction = () => {
    if (deductionTypes.length === 0) return;
    
    const currentDeductions = watch("deductions");
    setValue("deductions", [
      ...currentDeductions,
      {
        deduction: deductionTypes[0].id.toString(),
        is_percentage: false,
        value: "0",
      },
    ]);
  };
  
  const removeDeduction = (index: number) => {
    const currentDeductions = watch("deductions");
    setValue("deductions", currentDeductions.filter((_, i) => i !== index));
  };
  
  const onSubmit = async (data: SalaryStructureFormData) => {
    if (!can("add")) {
      toast.error("You don't have permission to create salary structures");
      return;
    }
    
    try {
      setLoading(true);
      
      // Convert overtime_rate to null if empty (for auto-calculation)
      const payload = {
        ...data,
        overtime_rate: data.overtime_rate ? data.overtime_rate : null,
      };
      
      await createSalaryStructure(payload);
      
      toast.success("Salary structure created successfully");
      router.push("/HR/payroll-management/salary-structures");
    } catch (error: any) {
      toast.error(error?.message || "Failed to create salary structure");
    } finally {
      setLoading(false);
    }
  };
  
  const calculateAllowanceAmount = (allowance: any) => {
    const basicSalary = parseFloat(watchedValues.basic_salary) || 0;
    const value = parseFloat(allowance.value) || 0;
    
    if (allowance.is_percentage) {
      return (basicSalary * value) / 100;
    }
    return value;
  };
  
  const calculateDeductionAmount = (deduction: any) => {
    const basicSalary = parseFloat(watchedValues.basic_salary) || 0;
    const value = parseFloat(deduction.value) || 0;
    
    if (deduction.is_percentage) {
      return (basicSalary * value) / 100;
    }
    return value;
  };
  
  const calculateTotalAllowances = () => {
    return watchedValues.allowances.reduce((total, allowance) => {
      return total + calculateAllowanceAmount(allowance);
    }, 0);
  };
  
  const calculateTotalDeductions = () => {
    return watchedValues.deductions.reduce((total, deduction) => {
      return total + calculateDeductionAmount(deduction);
    }, 0);
  };
  
  const calculateGrossSalary = () => {
    const basicSalary = parseFloat(watchedValues.basic_salary) || 0;
    return basicSalary + calculateTotalAllowances();
  };
  
  const calculateNetSalary = () => {
    return calculateGrossSalary() - calculateTotalDeductions();
  };
  
  if (!can("add")) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="py-8 text-center">
            <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
            <h2 className="text-2xl font-bold mb-2">Permission Denied</h2>
            <p className="text-muted-foreground mb-4">
              You don't have permission to create salary structures.
            </p>
            <Button asChild>
              <Link href="/HR/payroll-management">
                Back to Salary Structures
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <Button variant="ghost" asChild className="mb-4">
          <Link href="/HR/payroll-management">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Salary Structures
          </Link>
        </Button>
        
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {employee ? `Create Salary Structure for ${employee.full_name}` : "Create Salary Structure"}
          </h1>
          <p className="text-muted-foreground">
            Define employee salary structure with allowances, deductions, and overtime configuration
          </p>
        </div>
      </div>
      
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Employee Information */}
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
                {employee ? (
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{employee.full_name}</h3>
                        <p className="text-sm text-muted-foreground">
                          ID: {employee.emp_id} • Email: {employee.email}
                          {employee.department && ` • Department: ${employee.department}`}
                          {employee.designation && ` • Designation: ${employee.designation}`}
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
                                          {emp.department && ` • ${emp.department}`}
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
                    
                    {/* Hidden input for form validation */}
                    <Controller
                      name="employee"
                      control={control}
                      render={({ field }) => (
                        <input type="hidden" {...field} />
                      )}
                    />
                    {errors.employee && !employee && (
                      <p className="text-sm text-red-500">Please select an employee</p>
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
            
            {/* Salary Configuration */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Salary Configuration
                </CardTitle>
                <CardDescription>
                  Define basic salary and compensation structure
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="basic_salary">Basic Salary *</Label>
                    <Controller
                      name="basic_salary"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          id="basic_salary"
                          placeholder="e.g., 20000"
                          className={errors.basic_salary ? "border-red-500" : ""}
                        />
                      )}
                    />
                    {errors.basic_salary && (
                      <p className="text-sm text-red-500">{errors.basic_salary.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="working_days_per_month">Working Days/Month</Label>
                    <Controller
                      name="working_days_per_month"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          id="working_days_per_month"
                          placeholder="e.g., 26"
                          className={errors.working_days_per_month ? "border-red-500" : ""}
                        />
                      )}
                    />
                    {errors.working_days_per_month && (
                      <p className="text-sm text-red-500">{errors.working_days_per_month.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="hours_per_day">Hours Per Day</Label>
                    <Controller
                      name="hours_per_day"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          id="hours_per_day"
                          placeholder="e.g., 8.00"
                          className={errors.hours_per_day ? "border-red-500" : ""}
                        />
                      )}
                    />
                    {errors.hours_per_day && (
                      <p className="text-sm text-red-500">{errors.hours_per_day.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="bonus_percentage">Bonus Percentage</Label>
                    <Controller
                      name="bonus_percentage"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          id="bonus_percentage"
                          placeholder="e.g., 100"
                          className={errors.bonus_percentage ? "border-red-500" : ""}
                        />
                      )}
                    />
                    {errors.bonus_percentage && (
                      <p className="text-sm text-red-500">{errors.bonus_percentage.message}</p>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bonus_months">Bonus Months</Label>
                  <Controller
                    name="bonus_months"
                    control={control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        id="bonus_months"
                        placeholder="Comma-separated months (e.g., 6,10)"
                        className={errors.bonus_months ? "border-red-500" : ""}
                      />
                    )}
                  />
                  {errors.bonus_months && (
                    <p className="text-sm text-red-500">{errors.bonus_months.message}</p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    Enter month numbers (1-12) when bonus is paid, separated by commas
                  </p>
                </div>
              </CardContent>
            </Card>
            
            {/* Overtime Configuration */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Overtime Configuration
                </CardTitle>
                <CardDescription>
                  Define overtime calculation rules
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="overtime_multiplier">Overtime Multiplier</Label>
                    <Controller
                      name="overtime_multiplier"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          id="overtime_multiplier"
                          placeholder="e.g., 1.50"
                          className={errors.overtime_multiplier ? "border-red-500" : ""}
                        />
                      )}
                    />
                    {errors.overtime_multiplier && (
                      <p className="text-sm text-red-500">{errors.overtime_multiplier.message}</p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      1.5 = time-and-a-half, 2.0 = double time
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="overtime_rate">Overtime Rate (Optional)</Label>
                    <Controller
                      name="overtime_rate"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          id="overtime_rate"
                          placeholder="Leave empty for auto-calculation"
                          className={errors.overtime_rate ? "border-red-500" : ""}
                        />
                      )}
                    />
                    {errors.overtime_rate && (
                      <p className="text-sm text-red-500">{errors.overtime_rate.message}</p>
                    )}
                    <p className="text-sm text-muted-foreground">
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
                        {formatCurrency(parseFloat(calculatedRates.overtimeRate))}/hour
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
            
            {/* Allowances & Deductions */}
            <Tabs defaultValue="allowances">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="allowances">Allowances</TabsTrigger>
                <TabsTrigger value="deductions">Deductions</TabsTrigger>
              </TabsList>
              
              <TabsContent value="allowances">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Allowances</CardTitle>
                        <CardDescription>
                          Additional benefits on top of basic salary
                        </CardDescription>
                      </div>
                      <Button type="button" variant="outline" size="sm" onClick={addAllowance}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Allowance
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {watchedValues.allowances.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No allowances added. Click "Add Allowance" to add one.
                      </div>
                    ) : (
                      watchedValues.allowances.map((allowance, index) => {
                        const allowanceType = allowanceTypes.find(
                          a => a.id.toString() === allowance.allowance
                        );
                        
                        return (
                          <div key={index} className="border rounded-lg p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <Label className="font-medium">
                                  {allowanceType?.name || "Allowance"}
                                </Label>
                                {allowanceType?.description && (
                                  <p className="text-sm text-muted-foreground">
                                    {allowanceType.description}
                                  </p>
                                )}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeAllowance(index)}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="space-y-2">
                                <Label>Type</Label>
                                <Controller
                                  name={`allowances.${index}.allowance`}
                                  control={control}
                                  render={({ field }) => (
                                    <select
                                      {...field}
                                      className="w-full p-2 border rounded-md"
                                    >
                                      <option value="">Select Allowance</option>
                                      {allowanceTypes.map((type) => (
                                        <option key={type.id} value={type.id}>
                                          {type.name}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                />
                              </div>
                              
                              <div className="space-y-2">
                                <Label>Calculation Method</Label>
                                <Controller
                                  name={`allowances.${index}.is_percentage`}
                                  control={control}
                                  render={({ field }) => (
                                    <select
                                      {...field}
                                      onChange={(e) => field.onChange(e.target.value === "true")}
                                      value={field.value.toString()}
                                      className="w-full p-2 border rounded-md"
                                    >
                                      <option value="false">Fixed Amount</option>
                                      <option value="true">Percentage of Basic</option>
                                    </select>
                                  )}
                                />
                              </div>
                              
                              <div className="space-y-2">
                                <Label>
                                  {allowance.is_percentage ? "Percentage" : "Amount"}
                                </Label>
                                <Controller
                                  name={`allowances.${index}.value`}
                                  control={control}
                                  render={({ field }) => (
                                    <Input
                                      {...field}
                                      placeholder={allowance.is_percentage ? "e.g., 40" : "e.g., 5000"}
                                    />
                                  )}
                                />
                              </div>
                            </div>
                            
                            <div className="mt-3 pt-3 border-t">
                              <p className="text-sm">
                                Amount:{" "}
                                <span className="font-semibold">
                                  {formatCurrency(calculateAllowanceAmount(allowance))}
                                </span>
                                {allowance.is_percentage && (
                                  <span className="text-muted-foreground ml-2">
                                    ({allowance.value}% of basic)
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="deductions">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Deductions</CardTitle>
                        <CardDescription>
                          Amounts deducted from gross salary
                        </CardDescription>
                      </div>
                      <Button type="button" variant="outline" size="sm" onClick={addDeduction}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Deduction
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {watchedValues.deductions.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No deductions added. Click "Add Deduction" to add one.
                      </div>
                    ) : (
                      watchedValues.deductions.map((deduction, index) => {
                        const deductionType = deductionTypes.find(
                          d => d.id.toString() === deduction.deduction
                        );
                        
                        return (
                          <div key={index} className="border rounded-lg p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <Label className="font-medium">
                                  {deductionType?.name || "Deduction"}
                                </Label>
                                {deductionType?.description && (
                                  <p className="text-sm text-muted-foreground">
                                    {deductionType.description}
                                  </p>
                                )}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeDeduction(index)}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="space-y-2">
                                <Label>Type</Label>
                                <Controller
                                  name={`deductions.${index}.deduction`}
                                  control={control}
                                  render={({ field }) => (
                                    <select
                                      {...field}
                                      className="w-full p-2 border rounded-md"
                                    >
                                      <option value="">Select Deduction</option>
                                      {deductionTypes.map((type) => (
                                        <option key={type.id} value={type.id}>
                                          {type.name}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                />
                              </div>
                              
                              <div className="space-y-2">
                                <Label>Calculation Method</Label>
                                <Controller
                                  name={`deductions.${index}.is_percentage`}
                                  control={control}
                                  render={({ field }) => (
                                    <select
                                      {...field}
                                      onChange={(e) => field.onChange(e.target.value === "true")}
                                      value={field.value.toString()}
                                      className="w-full p-2 border rounded-md"
                                    >
                                      <option value="false">Fixed Amount</option>
                                      <option value="true">Percentage of Basic</option>
                                    </select>
                                  )}
                                />
                              </div>
                              
                              <div className="space-y-2">
                                <Label>
                                  {deduction.is_percentage ? "Percentage" : "Amount"}
                                </Label>
                                <Controller
                                  name={`deductions.${index}.value`}
                                  control={control}
                                  render={({ field }) => (
                                    <Input
                                      {...field}
                                      placeholder={deduction.is_percentage ? "e.g., 10" : "e.g., 1000"}
                                    />
                                  )}
                                />
                              </div>
                            </div>
                            
                            <div className="mt-3 pt-3 border-t">
                              <p className="text-sm">
                                Amount:{" "}
                                <span className="font-semibold">
                                  {formatCurrency(calculateDeductionAmount(deduction))}
                                </span>
                                {deduction.is_percentage && (
                                  <span className="text-muted-foreground ml-2">
                                    ({deduction.value}% of basic)
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
          
          {/* Right Column - Summary & Actions */}
          <div className="space-y-6">
            {/* Salary Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Salary Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Basic Salary:</span>
                    <span className="font-medium">
                      {formatCurrency(parseFloat(watchedValues.basic_salary) || 0)}
                    </span>
                  </div>
                  
                  {watchedValues.allowances.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Total Allowances:</span>
                        <span className="font-medium text-green-600">
                          + {formatCurrency(calculateTotalAllowances())}
                        </span>
                      </div>
                      <div className="pl-4 text-xs text-muted-foreground">
                        {watchedValues.allowances.length} item(s)
                      </div>
                    </div>
                  )}
                  
                  {watchedValues.deductions.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Total Deductions:</span>
                        <span className="font-medium text-red-600">
                          - {formatCurrency(calculateTotalDeductions())}
                        </span>
                      </div>
                      <div className="pl-4 text-xs text-muted-foreground">
                        {watchedValues.deductions.length} item(s)
                      </div>
                    </div>
                  )}
                  
                  <Separator />
                  
                  <div className="flex justify-between">
                    <span className="font-semibold">Gross Salary:</span>
                    <span className="font-bold">
                      {formatCurrency(calculateGrossSalary())}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="font-semibold">Net Salary:</span>
                    <span className="font-bold text-primary">
                      {formatCurrency(calculateNetSalary())}
                    </span>
                  </div>
                </div>
                
                {/* Overtime Calculation Preview */}
                <div className="pt-4 border-t">
                  <h4 className="font-semibold mb-2">Overtime Calculation</h4>
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Hourly Rate:</span>
                      <span>{formatCurrency(parseFloat(calculatedRates.hourlyRate))}/hour</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Overtime Rate:</span>
                      <span className="font-medium">
                        {formatCurrency(parseFloat(calculatedRates.overtimeRate))}/hour
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Action Buttons */}
            <Card>
              <CardFooter className="flex flex-col space-y-2">
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={loading || !employee}
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {employee ? "Create Salary Structure" : "Select Employee First"}
                </Button>
                <Button type="button" variant="outline" className="w-full" asChild>
                  <Link href="/HR/payroll-management/salary-structures">
                    Cancel
                  </Link>
                </Button>
              </CardFooter>
            </Card>
            
            {/* Info Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">How Overtime Works</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <p className="text-muted-foreground">
                  <strong>Auto-calculation:</strong> System calculates overtime rate based on:
                </p>
                <ul className="list-disc pl-4 text-muted-foreground">
                  <li>Basic salary</li>
                  <li>Working days per month</li>
                  <li>Hours per day</li>
                  <li>Overtime multiplier</li>
                </ul>
                <p className="text-muted-foreground">
                  <strong>Manual override:</strong> Enter a specific rate if needed.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}