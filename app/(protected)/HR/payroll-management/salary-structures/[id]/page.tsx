// app\(protected)\HR\payroll-management\salary-structures\[id]\page.tsx
"use client";

import { useState, useEffect, use } from "react"; // Add 'use' import
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
    Edit,
    Trash2,
    FileText,
    User,
    DollarSign,
    Clock,
    Percent,
    Calendar,
    Users,
    Building,
    Briefcase,
    Mail,
    Phone,
    MapPin,
    Loader2,
    CheckCircle,
    AlertCircle,
    Download,
    Copy,
    History,
    Plus,
    Minus,
} from "lucide-react";

// Server Actions & Types
import { getSalaryStructure, deleteSalaryStructure } from "../../actions/payroll-actions";
import { SalaryStructure } from "../../types/payroll-types";
import { MONTH_NAMES } from "../../types/payroll-types";

interface PageProps {
    params: Promise<{ id: string }>; // params is now a Promise
}

export default function SalaryStructureDetailPage({ params }: PageProps) {
    const router = useRouter();
    const { can } = useAuth();
    const [loading, setLoading] = useState(true);
    const [structure, setStructure] = useState<SalaryStructure | null>(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    
    // Unwrap params using React.use()
    const unwrappedParams = use(params);
    const structureId = unwrappedParams.id;

    useEffect(() => {
        fetchStructure();
    }, [structureId]); // Use structureId instead of params.id

    const fetchStructure = async () => {
        try {
            setLoading(true);
            const data = await getSalaryStructure(parseInt(structureId)); // Use structureId
            setStructure(data);
        } catch (error) {
            toast.error("Failed to load salary structure");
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

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success("Copied to clipboard");
    };

    if (loading) {
        return (
            <div className="container mx-auto p-6">
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="text-center">
                        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                        <p className="mt-4 text-muted-foreground">Loading salary structure details...</p>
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
    const bonusMonths = structure.bonus_months
        ? structure.bonus_months.split(',').map(m => parseInt(m.trim())).filter(m => m >= 1 && m <= 12)
        : [];

    return (
        <div className="container mx-auto p-6">
            <Toaster />

            {/* Header */}
            <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="outline" size="sm" asChild>
                            <Link href="/HR/payroll-management/salary-structures">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Structures
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Salary Structure</h1>
                            <p className="text-muted-foreground">
                                Detailed view of employee's salary structure
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        {can("change") && (
                            <Button asChild>
                                <Link href={`/HR/payroll-management/salary-structures/${structure.id}/edit`}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Structure
                                </Link>
                            </Button>
                        )}

                        <Button variant="outline" onClick={() => copyToClipboard(window.location.href)}>
                            <Copy className="mr-2 h-4 w-4" />
                            Copy Link
                        </Button>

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
                    <span className="text-foreground">{employee.full_name}</span>
                </div>
            </div>

            {/* Main Content */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Employee Info */}
                <div className="lg:col-span-1 space-y-6">
                    {/* Employee Card */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <User className="h-5 w-5" />
                                Employee Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                                    <User className="h-6 w-6 text-primary" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-lg">{employee.full_name}</h3>
                                    <p className="text-sm text-muted-foreground">ID: {employee.emp_id}</p>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm">{employee.email}</span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm">
                                        {(employee.department as any)?.department_name ||
                                            (typeof employee.department === 'string' ? employee.department : "No department")}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Building className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm">
                                        {(employee.branch as any)?.name ||
                                            (typeof employee.branch === 'string' ? employee.branch : "No branch")}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Users className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm">
                                        Status:{" "}
                                        <Badge
                                            variant="default"
                                            className={employee.is_active
                                                ? "bg-green-100 text-green-800 border-green-200"
                                                : "bg-red-100 text-red-800 border-red-200"
                                            }
                                        >
                                            {employee.is_active ? "Active" : "Inactive"}
                                        </Badge>
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Quick Stats */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium">Quick Stats</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">Total Allowances</span>
                                <span className="font-medium">{structure.allowances.length}</span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">Total Deductions</span>
                                <span className="font-medium">{structure.deductions.length}</span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">Created</span>
                                <span className="font-medium text-sm">
                                    {structure.created_at ? new Date(structure.created_at).toLocaleDateString() : "N/A"}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">Last Updated</span>
                                <span className="font-medium text-sm">
                                    {structure.updated_at ? new Date(structure.updated_at).toLocaleDateString() : "N/A"}
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column - Salary Details */}
                <div className="lg:col-span-2 space-y-6">
                    <Tabs defaultValue="overview">
                        <TabsList className="grid grid-cols-4">
                            <TabsTrigger value="overview">Overview</TabsTrigger>
                            <TabsTrigger value="allowances">Allowances</TabsTrigger>
                            <TabsTrigger value="deductions">Deductions</TabsTrigger>
                            <TabsTrigger value="history">History</TabsTrigger>
                        </TabsList>

                        {/* Overview Tab */}
                        <TabsContent value="overview" className="space-y-6">
                            {/* Salary Summary Card */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <DollarSign className="h-5 w-5" />
                                        Salary Summary
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <p className="text-sm text-muted-foreground">Basic Salary</p>
                                            <p className="text-2xl font-bold text-primary">
                                                {formatCurrency(structure.basic_salary)}
                                            </p>
                                            <p className="text-xs text-muted-foreground">Monthly</p>
                                        </div>

                                        <div className="space-y-1">
                                            <p className="text-sm text-muted-foreground">Overtime Rate</p>
                                            <p className="text-2xl font-bold text-amber-600">
                                                {formatCurrency(structure.overtime_rate)}/hr
                                            </p>
                                            <p className="text-xs text-muted-foreground">Per hour</p>
                                        </div>
                                    </div>

                                    <Separator />

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                                                <Percent className="h-4 w-4" />
                                                Bonus Percentage
                                            </p>
                                            <p className="text-xl font-semibold">{structure.bonus_percentage}%</p>
                                            <p className="text-xs text-muted-foreground">
                                                of basic salary
                                            </p>
                                        </div>

                                        <div className="space-y-1">
                                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                                                <Calendar className="h-4 w-4" />
                                                Bonus Months
                                            </p>
                                            <div className="flex flex-wrap gap-1">
                                                {bonusMonths.length > 0 ? (
                                                    bonusMonths.map(month => (
                                                        <Badge key={month} variant="outline">
                                                            {MONTH_NAMES[month - 1]}
                                                        </Badge>
                                                    ))
                                                ) : (
                                                    <p className="text-sm text-muted-foreground">No bonus months set</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Monthly Calculation Preview */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <FileText className="h-5 w-5" />
                                        Monthly Calculation Preview
                                    </CardTitle>
                                    <CardDescription>
                                        Estimated monthly earnings based on this structure
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {/* Basic Salary */}
                                        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                            <div className="flex items-center gap-2">
                                                <DollarSign className="h-4 w-4 text-muted-foreground" />
                                                <span className="font-medium">Basic Salary</span>
                                            </div>
                                            <span className="font-semibold">{formatCurrency(structure.basic_salary)}</span>
                                        </div>

                                        {/* Total Allowances */}
                                        <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                                            <div className="flex items-center gap-2">
                                                <Plus className="h-4 w-4 text-green-600" />
                                                <span className="font-medium text-green-700">Total Allowances</span>
                                            </div>
                                            <span className="font-semibold text-green-700">
                                                {formatCurrency(
                                                    structure.allowances.reduce((sum, allowance) => {
                                                        const value = parseFloat(allowance.value);
                                                        return allowance.is_percentage
                                                            ? sum + (parseFloat(structure.basic_salary) * value / 100)
                                                            : sum + value;
                                                    }, 0)
                                                )}
                                            </span>
                                        </div>

                                        {/* Total Deductions */}
                                        <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                                            <div className="flex items-center gap-2">
                                                <Minus className="h-4 w-4 text-red-600" />
                                                <span className="font-medium text-red-700">Total Deductions</span>
                                            </div>
                                            <span className="font-semibold text-red-700">
                                                {formatCurrency(
                                                    structure.deductions.reduce((sum, deduction) => {
                                                        const value = parseFloat(deduction.value);
                                                        return deduction.is_percentage
                                                            ? sum + (parseFloat(structure.basic_salary) * value / 100)
                                                            : sum + value;
                                                    }, 0)
                                                )}
                                            </span>
                                        </div>

                                        <Separator />

                                        {/* Estimated Net Salary */}
                                        <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg">
                                            <div className="flex items-center gap-2">
                                                <CheckCircle className="h-5 w-5 text-primary" />
                                                <span className="font-bold text-lg">Estimated Net Salary</span>
                                            </div>
                                            <span className="text-2xl font-bold text-primary">
                                                {formatCurrency(
                                                    parseFloat(structure.basic_salary) +
                                                    structure.allowances.reduce((sum, allowance) => {
                                                        const value = parseFloat(allowance.value);
                                                        return allowance.is_percentage
                                                            ? sum + (parseFloat(structure.basic_salary) * value / 100)
                                                            : sum + value;
                                                    }, 0) -
                                                    structure.deductions.reduce((sum, deduction) => {
                                                        const value = parseFloat(deduction.value);
                                                        return deduction.is_percentage
                                                            ? sum + (parseFloat(structure.basic_salary) * value / 100)
                                                            : sum + value;
                                                    }, 0)
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Allowances Tab */}
                        <TabsContent value="allowances" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Plus className="h-5 w-5 text-green-600" />
                                        Allowances
                                    </CardTitle>
                                    <CardDescription>
                                        Additional earnings included in the salary
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {structure.allowances.length === 0 ? (
                                        <div className="text-center py-8">
                                            <FileText className="h-12 w-12 text-muted-foreground mx-auto opacity-50" />
                                            <p className="mt-4 text-muted-foreground">No allowances configured</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {structure.allowances.map((allowance) => (
                                                <div key={allowance.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-semibold">{allowance.allowance_name}</span>
                                                            <Badge variant={allowance.is_percentage ? "secondary" : "outline"}>
                                                                {allowance.is_percentage ? "Percentage" : "Fixed"}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-sm text-muted-foreground mt-1">
                                                            Value: {allowance.value} {allowance.is_percentage ? "%" : "৳"}
                                                            {allowance.is_percentage && ` of basic salary (${formatCurrency(parseFloat(structure.basic_salary) * parseFloat(allowance.value) / 100)})`}
                                                        </p>
                                                    </div>
                                                    <span className="font-bold text-green-700">
                                                        {allowance.is_percentage
                                                            ? formatCurrency(parseFloat(structure.basic_salary) * parseFloat(allowance.value) / 100)
                                                            : formatCurrency(allowance.value)
                                                        }
                                                    </span>
                                                </div>
                                            ))}

                                            <div className="flex items-center justify-between p-4 border-t font-bold">
                                                <span>Total Allowances</span>
                                                <span className="text-green-700">
                                                    {formatCurrency(
                                                        structure.allowances.reduce((sum, allowance) => {
                                                            const value = parseFloat(allowance.value);
                                                            return allowance.is_percentage
                                                                ? sum + (parseFloat(structure.basic_salary) * value / 100)
                                                                : sum + value;
                                                        }, 0)
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Deductions Tab */}
                        <TabsContent value="deductions" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Minus className="h-5 w-5 text-red-600" />
                                        Deductions
                                    </CardTitle>
                                    <CardDescription>
                                        Amounts deducted from the salary
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {structure.deductions.length === 0 ? (
                                        <div className="text-center py-8">
                                            <FileText className="h-12 w-12 text-muted-foreground mx-auto opacity-50" />
                                            <p className="mt-4 text-muted-foreground">No deductions configured</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {structure.deductions.map((deduction) => (
                                                <div key={deduction.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-semibold">{deduction.deduction_name}</span>
                                                            <Badge variant={deduction.is_percentage ? "secondary" : "outline"}>
                                                                {deduction.is_percentage ? "Percentage" : "Fixed"}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-sm text-muted-foreground mt-1">
                                                            Value: {deduction.value} {deduction.is_percentage ? "%" : "৳"}
                                                            {deduction.is_percentage && ` of basic salary (${formatCurrency(parseFloat(structure.basic_salary) * parseFloat(deduction.value) / 100)})`}
                                                        </p>
                                                    </div>
                                                    <span className="font-bold text-red-700">
                                                        {deduction.is_percentage
                                                            ? formatCurrency(parseFloat(structure.basic_salary) * parseFloat(deduction.value) / 100)
                                                            : formatCurrency(deduction.value)
                                                        }
                                                    </span>
                                                </div>
                                            ))}

                                            <div className="flex items-center justify-between p-4 border-t font-bold">
                                                <span>Total Deductions</span>
                                                <span className="text-red-700">
                                                    {formatCurrency(
                                                        structure.deductions.reduce((sum, deduction) => {
                                                            const value = parseFloat(deduction.value);
                                                            return deduction.is_percentage
                                                                ? sum + (parseFloat(structure.basic_salary) * value / 100)
                                                                : sum + value;
                                                        }, 0)
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* History Tab */}
                        <TabsContent value="history" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <History className="h-5 w-5" />
                                        Structure History
                                    </CardTitle>
                                    <CardDescription>
                                        Timeline of changes to this salary structure
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        <div className="flex items-start gap-3">
                                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                                                <FileText className="h-4 w-4 text-blue-600" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-medium">Structure Created</span>
                                                    <span className="text-sm text-muted-foreground">
                                                        {structure.created_at ? new Date(structure.created_at).toLocaleString() : "N/A"}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-muted-foreground mt-1">
                                                    Initial salary structure setup
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100">
                                                <Edit className="h-4 w-4 text-green-600" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-medium">Last Updated</span>
                                                    <span className="text-sm text-muted-foreground">
                                                        {structure.updated_at ? new Date(structure.updated_at).toLocaleString() : "N/A"}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-muted-foreground mt-1">
                                                    Most recent modification
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
            </div>

            {/* Action Buttons Footer */}
            <div className="mt-8 flex justify-between items-center">
                <div className="text-sm text-muted-foreground">
                    Structure ID: <code className="bg-muted px-2 py-1 rounded">{structure.id}</code>
                </div>

                <div className="flex gap-3">
                    <Button variant="outline" asChild>
                        <Link href={`/HR/payroll-management/salary-structures`}>
                            Back to List
                        </Link>
                    </Button>

                    {can("change") && (
                        <Button asChild>
                            <Link href={`/HR/payroll-management/salary-structures/${structure.id}/edit`}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Structure
                            </Link>
                        </Button>
                    )}

                    <Button variant="outline">
                        <Download className="mr-2 h-4 w-4" />
                        Export PDF
                    </Button>
                </div>
            </div>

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
                                Are you sure you want to delete the salary structure for <strong>{employee.full_name}</strong>?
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
                                <p className="text-sm">Employee: {employee.full_name} ({employee.emp_id})</p>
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