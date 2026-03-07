// app/(protected)/HR/payroll-management/salary-structures/[id]/edit/page.tsx
"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Icons
import {
    ArrowLeft,
    Save,
    Trash2,
    Loader2,
    Calculator,
    DollarSign,
    Clock,
    Percent,
    Calendar,
    Plus,
    Minus,
    AlertCircle,
    User,
    FileText,
} from "lucide-react";

// Server Actions & Types
import { 
    getSalaryStructure, 
    updateSalaryStructure, 
    deleteSalaryStructure,
    getAllowances,
    getDeductions 
} from "../../../actions/payroll-actions";
import { SalaryStructure, Allowance, Deduction } from "../../../types/payroll-types";
import { MONTH_NAMES } from "../../../types/payroll-types";

// Validation Schema
const salaryStructureSchema = z.object({
    basic_salary: z.string()
        .min(1, "Basic salary is required")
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
    
    // Dates
    effective_start_date: z.string().min(1, "Start date is required"),
    effective_end_date: z.string().optional(),
    
    // Arrays
    allowances: z.array(z.object({
        id: z.number().optional(),
        allowance: z.string().min(1, "Allowance type is required"),
        is_percentage: z.boolean(),
        value: z.string().refine(val => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, 
            "Must be a positive number"),
    })),
    deductions: z.array(z.object({
        id: z.number().optional(),
        deduction: z.string().min(1, "Deduction type is required"),
        is_percentage: z.boolean(),
        value: z.string().refine(val => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, 
            "Must be a positive number"),
    })),
});

type SalaryStructureFormData = z.infer<typeof salaryStructureSchema>;

interface PageProps {
    params: Promise<{ id: string }>;
}

export default function EditSalaryStructurePage({ params }: PageProps) {
    const router = useRouter();
    const { can } = useAuth();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [structure, setStructure] = useState<SalaryStructure | null>(null);
    const [allowances, setAllowances] = useState<Allowance[]>([]);
    const [deductions, setDeductions] = useState<Deduction[]>([]);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    
    // Unwrap params
    const unwrappedParams = use(params);
    const structureId = unwrappedParams.id;

    const {
        control,
        handleSubmit,
        watch,
        setValue,
        reset,
        formState: { errors, isDirty },
    } = useForm<SalaryStructureFormData>({
        resolver: zodResolver(salaryStructureSchema),
        defaultValues: {
            basic_salary: "",
            working_days_per_month: "26",
            hours_per_day: "8.00",
            overtime_multiplier: "1.50",
            overtime_rate: "",
            bonus_percentage: "100.00",
            bonus_months: "6,10",
            effective_start_date: new Date().toISOString().split('T')[0],
            effective_end_date: "",
            allowances: [],
            deductions: [],
        },
    });

    // Watch values for real-time calculations
    const watchedValues = watch();
    const [calculatedRates, setCalculatedRates] = useState({
        hourlyRate: "0.00",
        overtimeRate: "0.00",
        isAutoCalculated: true,
    });

    useEffect(() => {
        if (!can("change")) {
            toast.error("You don't have permission to edit salary structures");
            router.push("/HR/payroll-management/salary-structures");
            return;
        }
        fetchData();
    }, [can, router]);

    useEffect(() => {
        // Calculate rates whenever relevant fields change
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

    const fetchData = async () => {
        try {
            setLoading(true);
            
            // Fetch all data in parallel
            const [structureData, allowancesResponse, deductionsResponse] = await Promise.all([
                getSalaryStructure(parseInt(structureId)),
                getAllowances(),
                getDeductions(),
            ]);
            
            setStructure(structureData);
            
            // Handle paginated responses - extract the results array
            if (allowancesResponse && 'results' in allowancesResponse) {
                setAllowances(allowancesResponse.results);
            } else {
                setAllowances(allowancesResponse as Allowance[]);
            }
            
            if (deductionsResponse && 'results' in deductionsResponse) {
                setDeductions(deductionsResponse.results);
            } else {
                setDeductions(deductionsResponse as Deduction[]);
            }
            
            // Populate form with existing data
            reset({
                basic_salary: structureData.basic_salary,
                working_days_per_month: structureData.working_days_per_month?.toString() || "26",
                hours_per_day: structureData.hours_per_day || "8.00",
                overtime_multiplier: structureData.overtime_multiplier || "1.50",
                overtime_rate: structureData.overtime_rate || "",
                bonus_percentage: structureData.bonus_percentage || "100.00",
                bonus_months: structureData.bonus_months || "6,10",
                effective_start_date: structureData.effective_start_date?.split('T')[0] || new Date().toISOString().split('T')[0],
                effective_end_date: structureData.effective_end_date?.split('T')[0] || "",
                allowances: structureData.allowances.map(allowance => ({
                    id: allowance.id,
                    allowance: allowance.allowance_id?.toString() || allowance.allowance?.id?.toString() || "",
                    is_percentage: allowance.is_percentage,
                    value: allowance.value,
                })),
                deductions: structureData.deductions.map(deduction => ({
                    id: deduction.id,
                    deduction: deduction.deduction_id?.toString() || deduction.deduction?.id?.toString() || "",
                    is_percentage: deduction.is_percentage,
                    value: deduction.value,
                })),
            });
        } catch (error) {
            toast.error("Failed to load salary structure data");
            console.error(error);
            router.push("/HR/payroll-management/salary-structures");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!structure || !can("delete")) return;

        setIsDeleting(true);
        try {
            await deleteSalaryStructure(structure.id);
            toast.success("Salary structure deleted successfully");
            router.push("/HR/payroll-management/salary-structures");
        } catch (error) {
            toast.error("Failed to delete salary structure");
        } finally {
            setIsDeleting(false);
            setDeleteDialogOpen(false);
        }
    };

    const formatCurrency = (amount: string | number) => {
        const num = typeof amount === 'string' ? parseFloat(amount) : amount;
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(num);
    };

    const addAllowance = () => {
        if (allowances.length === 0) return;
        
        const currentAllowances = watch("allowances");
        setValue("allowances", [
            ...currentAllowances,
            {
                allowance: allowances[0].id.toString(),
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
        if (deductions.length === 0) return;
        
        const currentDeductions = watch("deductions");
        setValue("deductions", [
            ...currentDeductions,
            {
                deduction: deductions[0].id.toString(),
                is_percentage: false,
                value: "0",
            },
        ]);
    };

    const removeDeduction = (index: number) => {
        const currentDeductions = watch("deductions");
        setValue("deductions", currentDeductions.filter((_, i) => i !== index));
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

    const onSubmit = async (data: SalaryStructureFormData) => {
        if (!structure || !can("change")) return;

        setSaving(true);
        try {
            const payload = {
                ...data,
                overtime_rate: data.overtime_rate ? data.overtime_rate : null,
                effective_end_date: data.effective_end_date || null,
                allowances: data.allowances.map(allowance => ({
                    allowance: parseInt(allowance.allowance),
                    is_percentage: allowance.is_percentage,
                    value: allowance.value
                })),
                deductions: data.deductions.map(deduction => ({
                    deduction: parseInt(deduction.deduction),
                    is_percentage: deduction.is_percentage,
                    value: deduction.value
                }))
            };

            await updateSalaryStructure(structure.id, payload);
            toast.success("Salary structure updated successfully");
            router.push(`/HR/payroll-management/salary-structures/${structure.id}`);
            router.refresh();
        } catch (error: any) {
            toast.error(error?.message || "Failed to update salary structure");
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        if (isDirty) {
            if (confirm("You have unsaved changes. Are you sure you want to leave?")) {
                router.push(`/HR/payroll-management/salary-structures/${structureId}`);
            }
        } else {
            router.push(`/HR/payroll-management/salary-structures/${structureId}`);
        }
    };

    if (loading) {
        return (
            <div className="container mx-auto p-6">
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="text-center">
                        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                        <p className="mt-4 text-muted-foreground">Loading salary structure...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!structure) {
        return (
            <div className="container mx-auto p-6">
                <div className="text-center">
                    <h2 className="text-2xl font-bold mb-2">Salary Structure Not Found</h2>
                    <p className="text-muted-foreground mb-6">
                        The requested salary structure does not exist or has been deleted.
                    </p>
                    <Button asChild>
                        <Link href="/HR/payroll-management/salary-structures">
                            Back to Salary Structures
                        </Link>
                    </Button>
                </div>
            </div>
        );
    }

    const employee = structure.employee_details;

    return (
        <div className="container mx-auto p-6">
            <Toaster />
            
            {/* Header */}
            <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="outline" size="sm" onClick={handleCancel}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Cancel
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">
                                Edit Salary Structure - {employee?.full_name}
                            </h1>
                            <p className="text-muted-foreground">
                                Update employee's salary configuration
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        {can("delete") && (
                            <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                            </Button>
                        )}
                    </div>
                </div>

                {/* Breadcrumb */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Link href="/HR/dashboard" className="hover:text-primary">
                        HR
                    </Link>
                    <span>/</span>
                    <Link href="/HR/payroll-management" className="hover:text-primary">
                        Payroll
                    </Link>
                    <span>/</span>
                    <Link href="/HR/payroll-management/salary-structures" className="hover:text-primary">
                        Salary Structures
                    </Link>
                    <span>/</span>
                    <Link href={`/HR/payroll-management/salary-structures/${structure.id}`} className="hover:text-primary">
                        {employee?.full_name}
                    </Link>
                    <span>/</span>
                    <span className="text-foreground">Edit</span>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)}>
                <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Main Form */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Employee Info (Read-only) */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <User className="h-5 w-5" />
                                    Employee Information
                                </CardTitle>
                                <CardDescription>
                                    Employee details (cannot be changed)
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                                        <User className="h-5 w-5 text-primary" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold">{employee?.full_name}</h3>
                                        <p className="text-sm text-muted-foreground">
                                            ID: {employee?.emp_id} • Email: {employee?.email}
                                        </p>
                                    </div>
                                </div>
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

                        {/* Allowances */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="flex items-center gap-2">
                                            <Plus className="h-5 w-5 text-green-600" />
                                            Allowances
                                        </CardTitle>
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
                                {errors.allowances && (
                                    <div className="p-3 bg-red-50 text-red-700 rounded-md">
                                        {errors.allowances.message}
                                    </div>
                                )}
                                
                                {watchedValues.allowances.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        No allowances added. Click "Add Allowance" to add one.
                                    </div>
                                ) : (
                                    watchedValues.allowances.map((allowance, index) => {
                                        const allowanceType = allowances.find(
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
                                                                    {allowances.map((type) => (
                                                                        <option key={type.id} value={type.id.toString()}>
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

                        {/* Deductions */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="flex items-center gap-2">
                                            <Minus className="h-5 w-5 text-red-600" />
                                            Deductions
                                        </CardTitle>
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
                                        {errors.deductions.message}
                                    </div>
                                )}
                                
                                {watchedValues.deductions.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        No deductions added. Click "Add Deduction" to add one.
                                    </div>
                                ) : (
                                    watchedValues.deductions.map((deduction, index) => {
                                        const deductionType = deductions.find(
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
                                                                    {deductions.map((type) => (
                                                                        <option key={type.id} value={type.id.toString()}>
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

                        {/* Effective Dates */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Calendar className="h-5 w-5" />
                                    Effective Dates
                                </CardTitle>
                                <CardDescription>
                                    When this salary structure should be applied
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="effective_start_date">Start Date *</Label>
                                    <Controller
                                        name="effective_start_date"
                                        control={control}
                                        render={({ field }) => (
                                            <Input
                                                {...field}
                                                id="effective_start_date"
                                                type="date"
                                                className={errors.effective_start_date ? "border-red-500" : ""}
                                            />
                                        )}
                                    />
                                    {errors.effective_start_date && (
                                        <p className="text-sm text-red-500">{errors.effective_start_date.message}</p>
                                    )}
                                </div>
                                
                                <div className="space-y-2">
                                    <Label htmlFor="effective_end_date">End Date (Optional)</Label>
                                    <Controller
                                        name="effective_end_date"
                                        control={control}
                                        render={({ field }) => (
                                            <Input
                                                {...field}
                                                id="effective_end_date"
                                                type="date"
                                                placeholder="Leave empty for ongoing structure"
                                            />
                                        )}
                                    />
                                    <p className="text-sm text-muted-foreground">
                                        Leave empty if this structure is currently active
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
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
                            <CardContent className="pt-6">
                                <div className="space-y-3">
                                    <Button 
                                        type="submit" 
                                        className="w-full" 
                                        disabled={saving || !isDirty}
                                    >
                                        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        <Save className="mr-2 h-4 w-4" />
                                        Save Changes
                                    </Button>
                                    
                                    <Button 
                                        type="button" 
                                        variant="outline" 
                                        className="w-full"
                                        onClick={handleCancel}
                                        disabled={saving}
                                    >
                                        Cancel
                                    </Button>
                                    
                                    <Separator />
                                    
                                    <Button 
                                        type="button" 
                                        variant="outline" 
                                        className="w-full"
                                        onClick={() => router.push(`/HR/payroll-management/salary-structures/${structure.id}`)}
                                    >
                                        <FileText className="mr-2 h-4 w-4" />
                                        View Structure
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                        
                        {/* Changes Summary */}
                        {isDirty && (
                            <Card className="border-yellow-500 bg-yellow-50">
                                <CardContent className="pt-6">
                                    <div className="flex items-start gap-3">
                                        <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                                        <div>
                                            <h4 className="font-semibold text-yellow-800">Unsaved Changes</h4>
                                            <p className="text-sm text-yellow-700 mt-1">
                                                You have unsaved changes to this salary structure.
                                                Click "Save Changes" to update or "Cancel" to discard.
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </form>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                            <AlertCircle className="h-5 w-5 text-red-500" />
                            Delete Salary Structure
                        </AlertDialogTitle>
                        <AlertDialogDescription className="space-y-4">
                            <p className="font-medium">
                                Are you sure you want to delete the salary structure for <strong>{employee?.full_name}</strong>?
                            </p>

                            <div className="rounded-lg bg-red-50 p-4 border border-red-200">
                                <p className="text-sm font-medium text-red-800 mb-2">This action will:</p>
                                <ul className="text-sm text-red-700 list-disc pl-4 space-y-1">
                                    <li>Permanently delete this salary structure</li>
                                    <li>Remove all associated allowances and deductions</li>
                                    <li>Affect future payroll calculations for this employee</li>
                                    <li>Cannot be undone</li>
                                </ul>
                            </div>

                            <div className="rounded-lg bg-muted p-4">
                                <p className="text-sm font-medium mb-1">Structure Details:</p>
                                <p className="text-sm">Employee: {employee?.full_name} ({employee?.emp_id})</p>
                                <p className="text-sm">Basic Salary: {formatCurrency(structure.basic_salary)}</p>
                                <p className="text-sm">Allowances: {structure.allowances.length}</p>
                                <p className="text-sm">Deductions: {structure.deductions.length}</p>
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
                            disabled={isDeleting}
                        >
                            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Delete Structure
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}