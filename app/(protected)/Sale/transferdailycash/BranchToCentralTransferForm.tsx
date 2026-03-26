// app\(protected)\Sale\transferdailycash\BranchToCentralTransferForm.tsx
"use client";

import * as React from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from 'next/link';
import { createCashToCentralTransfer, getCashAccounts, getCentralCashes } from "./actions/dailycashActions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Branch } from "@/app/(protected)/Settings/branch/types/branchtypes";
import * as S from './actions/schemas';
import { Toaster } from "@/components/ui/sonner";

interface FormAccount {
    value: string;
    label: string;
    type: 'Cash' | 'Central Cash';
    details: {
        name?: string;
        branchName?: string;
    };
}

// Fixed Zod schema with proper type handling
const formSchema = z.object({
    amount: z.union([
        z.number().min(0.01, "Amount must be greater than 0."),
        z.string().transform((val) => parseFloat(val)).pipe(z.number().min(0.01, "Amount must be greater than 0."))
    ]),
    toAccountId: z.string().min(1, "You must select a destination central cash account."),
    notes: z.string().optional(),
});

type FormValues = {
    amount: number;
    toAccountId: string;
    notes?: string;
};

interface BranchCashTransferProps {
    branches: Branch[];
    userData: {
        id: number;
        branch?: number | { id: number; name: string } | null;
    } | null;
}

export function BranchCashTransferForm({ branches, userData }: BranchCashTransferProps) {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [cashAccountId, setCashAccountId] = React.useState<string | null>(null);
    const [centralCashAccounts, setCentralCashAccounts] = React.useState<FormAccount[]>([]);
    const [isLoading, setIsLoading] = React.useState(false);
    
    const getUserId = (): number => { 
        if (!userData || !userData.id) return 0; 
        return userData.id; 
    };
    
    const getUserBranchId = (): string => { 
        if (!userData?.branch) return ""; 
        if (typeof userData.branch === 'number') { 
            return userData.branch.toString(); 
        } else if (userData.branch && typeof userData.branch === 'object') { 
            return userData.branch.id.toString(); 
        } 
        return ""; 
    };
    
    const userBranchId = getUserBranchId();
    const userBranch = branches.find(b => b.id.toString() === userBranchId);
    const hasNoBranch = !userBranchId || !userBranch;
    
    // Initialize form with explicit type casting
    const form = useForm<FormValues>({ 
        resolver: zodResolver(formSchema) as any, // Type cast to fix version incompatibility
        defaultValues: { 
            amount: 0, 
            toAccountId: "", 
            notes: "" 
        }, 
        mode: "onChange", 
    });
    
    React.useEffect(() => { 
        const fetchData = async () => { 
            if (hasNoBranch) { 
                setCashAccountId(null); 
                setCentralCashAccounts([]); 
                return; 
            } 
            setIsLoading(true); 
            try { 
                // Fetch the branch's specific cash account
                const cashAccountsData = await getCashAccounts({ branch: userBranchId });
                if (cashAccountsData.length > 0) { 
                    // We only care if an account exists; we don't need its ID for display purposes here 
                    // but we store a placeholder ID to indicate availability.
                    setCashAccountId(`cashaccount-${cashAccountsData[0].id}`); 
                } else { 
                    toast.error("No cash account found for your branch"); 
                } 
                
                // Fetch all central cash accounts
                const centralCashesData = await getCentralCashes(); 
                const centralCashAccountsFormatted: FormAccount[] = centralCashesData.map(acc => ({ 
                    value: `centralcash-${acc.id}`, 
                    label: `${acc.name} (${acc.location})`, 
                    type: 'Central Cash' as const, 
                    details: { name: acc.name } 
                })); 
                setCentralCashAccounts(centralCashAccountsFormatted); 
            } catch (error) { 
                console.error("Data Fetch Error:", error); 
                toast.error("Failed to load account data."); 
            } finally { 
                setIsLoading(false); 
            } 
        }; 
        fetchData(); 
    }, [userBranchId, userBranch, hasNoBranch]);
    
    const onSubmit = async (data: FormValues) => {
        if (hasNoBranch) {
            toast.error("No branch assigned to your account.");
            return;
        }
        if (!cashAccountId) {
            toast.error("No cash account available for your branch.");
            return;
        }
        setIsSubmitting(true);
        const toastId = toast.loading("Creating transfer...");
        try {
            const userId = getUserId();
            if (!userBranch || userId === 0) {
                throw new Error("Missing required information. Please check user data.");
            }
            
            // Extract selected Central Cash details
            const centralCashAccount = centralCashAccounts.find(acc => acc.value === data.toAccountId);
            if (!centralCashAccount || !centralCashAccount.details.name) {
                throw new Error("Selected Central Cash account details are missing.");
            }
            
            const payload: S.CreateCashToCentralTransferPayload = {
                branch_name: userBranch.name,
                user: userId,
                amount: data.amount,
                // Since this is a Cash to Central Cash transfer, the 'from' account is implicitly 
                // the user's branch main cash, represented by 'Cash' type.
                from_account: { account_type: 'Cash' as const }, 
                to_account: { 
                    account_type: 'Central Cash' as const, 
                    account_name: centralCashAccount.details.name
                },
                notes: data.notes || undefined,
            };
            
            await createCashToCentralTransfer(payload);
            
            toast.success("Transfer created successfully", { id: toastId });
            form.reset({ amount: 0, toAccountId: "", notes: "" });
            router.push('/Sale/dashboard');
            
        } catch (error: any) {
            console.error("Transfer submission error:", error);
            // Assuming errors from the server action might be complex objects, extract message safely
            const errorMessage = (error instanceof Error ? error.message : String(error)) || "An unexpected error occurred. Please try again.";
            toast.error("Transfer failed", { 
                id: toastId, 
                description: errorMessage 
            });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    // Create a handler that bypasses the TypeScript issue for form submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // The cast to void prevents a TypeScript error about async function return types in JSX event handlers
        void form.handleSubmit(onSubmit)(e); 
    };
    
    return (
        <div className="w-full max-w-4xl mx-auto mt-8 space-y-6">
            <Toaster />

            <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                    {/* NOTE: This implementation uses a static Link to navigate back to /Sale */}
                    <Link href="/Sale">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Link>
                </Button>
            </div>

            {hasNoBranch ? (
                <Card>
                    <CardHeader>
                        <CardTitle>Branch Cash to Central Cash Transfer</CardTitle>
                        <CardDescription>
                            Transfer operations require a branch assignment.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col items-center justify-center p-8 text-center">
                            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                                <Loader2 className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <h3 className="text-xl font-semibold mb-2">No Branch Assigned</h3>
                            <p className="text-muted-foreground mb-4">
                                Your account is not assigned to any branch. Please contact your administrator.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardHeader>
                        <CardTitle>Branch Cash to Central Cash Transfer</CardTitle>
                        <CardDescription>
                            Transfer funds from <strong>{userBranch?.name}</strong> cash account to a central cash account.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Form {...form}>
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="p-4 border rounded-lg bg-muted/30 space-y-4">
                                    <h3 className="font-medium">Transfer Summary</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                                        <div className="space-y-1">
                                            <p className="text-sm text-gray-500">From</p>
                                            <div className="flex items-center gap-2">
                                                <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                                                <p className="font-medium">{userBranch?.name} Main Cash</p>
                                            </div>
                                        </div>
                                        <div className="space-y-1 flex flex-col items-center">
                                            <p className="text-sm text-gray-500">Direction</p>
                                            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                                                <svg className="h-4 w-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                                </svg>
                                            </div>
                                        </div>
                                        <div className="space-y-1 text-right md:text-left">
                                            <p className="text-sm text-gray-500">To Account</p>
                                            <p className="font-medium text-blue-600">
                                                {form.watch("toAccountId") 
                                                    ? centralCashAccounts.find(acc => acc.value === form.watch("toAccountId"))?.label 
                                                    : "Select Destination"}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <FormField 
                                        control={form.control} 
                                        name="amount" 
                                        render={({ field }) => ( 
                                            <FormItem>
                                                <FormLabel>Transfer Amount</FormLabel>
                                                <FormControl>
                                                    <Input 
                                                        type="number" 
                                                        step="0.01" 
                                                        min="0.01" 
                                                        placeholder="0.00" 
                                                        // Ensure value is handled as string for controlled input consistency, 
                                                        // but validation handles number conversion.
                                                        value={field.value === 0 ? "" : String(field.value)}
                                                        onChange={(e) => { 
                                                            const value = parseFloat(e.target.value);
                                                            // Pass NaN or 0 if input is empty/invalid, let Zod handle the error message
                                                            field.onChange(isNaN(value) ? e.target.value : value);
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem> 
                                        )} 
                                    />
                                    
                                    <FormField 
                                        control={form.control} 
                                        name="toAccountId" 
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>To Central Cash Account</FormLabel>
                                                <Select 
                                                    onValueChange={field.onChange} 
                                                    value={field.value} 
                                                    disabled={isLoading}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue 
                                                                placeholder={isLoading ? "Loading accounts..." : "Select central cash account..."} 
                                                            />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {centralCashAccounts.map(acc => (
                                                            <SelectItem key={acc.value} value={acc.value}>
                                                                {acc.label}
                                                            </SelectItem>
                                                        ))}
                                                        {centralCashAccounts.length === 0 && !isLoading && (
                                                            <div className="p-2 text-sm text-center text-muted-foreground">
                                                                No Central Cash accounts found.
                                                            </div>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )} 
                                    />
                                </div>
                                
                                <FormField 
                                    control={form.control} 
                                    name="notes" 
                                    render={({ field }) => ( 
                                        <FormItem>
                                            <FormLabel>Transfer Notes (Optional)</FormLabel>
                                            <FormControl>
                                                <Textarea 
                                                    placeholder="e.g., Sent via branch messenger John Doe..." 
                                                    className="resize-none" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem> 
                                    )} 
                                />
                                
                                <div className="flex justify-end">
                                    <Button 
                                        type="submit" 
                                        disabled={isSubmitting || isLoading || !form.formState.isValid || !cashAccountId} 
                                        className="min-w-32"
                                    >
                                        {isSubmitting ? ( 
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Creating...
                                            </> 
                                        ) : ( 
                                            "Create Transfer" 
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </Form>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}