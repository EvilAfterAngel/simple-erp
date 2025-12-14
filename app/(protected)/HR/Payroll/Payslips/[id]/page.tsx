// app/(protected)/HR/Payroll/Payslips/[id]/page.tsx

"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { format } from "date-fns";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Printer } from "lucide-react";

import { getPayslip } from "../../actions/practions";
import { Payslip } from "../../types/prtypes";
import { cn } from "@/lib/utils";

// Helper to format the currency strings from the API
const formatCurrency = (amount: string | number) => {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numericAmount)) {
    return "N/A";
  }
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(numericAmount);
};

// A reusable component for a single line item in the payslip
const DetailRow = ({ label, value, isBold = false }: { label: string; value: string | React.ReactNode; isBold?: boolean }) => (
  <div className="flex justify-between items-center py-2">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className={cn("text-sm font-medium", isBold && "font-bold text-base")}>{value}</p>
  </div>
);

export default function PayslipDetailPage({ params }: { params: { id: string } }) {
  const [payslip, setPayslip] = useState<Payslip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPayslipData = async () => {
      setLoading(true);
      setError(null);
      try {
        if (!params.id) {
          throw new Error("Payslip ID is missing.");
        }
        const data = await getPayslip(Number(params.id));
        setPayslip(data);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch payslip details.';
        setError(errorMessage);
        toast.error(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchPayslipData();
  }, [params.id]);
  
  const handlePrint = () => {
    window.print();
  };
  
  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-10 w-full" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-24 w-full" />
              </div>
              <div className="space-y-4">
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-24 w-full" />
              </div>
            </div>
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8 text-center text-destructive">
        <p>{error}</p>
        <Button asChild variant="link" className="mt-4">
          <Link href="/HR/Payroll/Payslips">Go back to Payslips</Link>
        </Button>
      </div>
    );
  }

  if (!payslip) {
    return (
      <div className="container mx-auto py-8 text-center">
        <p>Payslip not found.</p>
        <Button asChild variant="link" className="mt-4">
          <Link href="/HR/Payroll/Payslips">Go back to Payslips</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Button asChild variant="outline">
          <Link href="/HR/Payroll/Payslips"><ArrowLeft className="mr-2 h-4 w-4" /> Back to List</Link>
        </Button>
        <Button onClick={handlePrint}>
          <Printer className="mr-2 h-4 w-4" /> Print Payslip
        </Button>
      </div>
      
      <Card id="payslip-content" className="print:shadow-none print:border-none">
        <CardHeader className="text-center">
            {/* You can add your company logo here */}
            {/* <img src="/logo.png" alt="Company Logo" className="mx-auto h-16 w-auto" /> */}
            <h2 className="text-2xl font-bold mt-4">Payslip</h2>
            <CardDescription>
                For the period of {format(new Date(payslip.period.year, payslip.period.month - 1, 1), 'MMMM yyyy')}
            </CardDescription>
        </CardHeader>

        <CardContent className="px-6 py-4 md:px-8 md:py-6">
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm mb-6">
                <div>
                    <p className="font-semibold">{payslip.employee.full_name}</p>
                    <p className="text-muted-foreground">{payslip.employee.email}</p>
                </div>
                <div className="text-right">
                    <p><span className="font-semibold">Pay Date:</span> {payslip.payment_date ? format(new Date(payslip.payment_date), 'PPP') : 'N/A'}</p>
                    <p><span className="font-semibold">Status:</span> {payslip.status}</p>
                </div>
            </div>

            <Separator className="my-4" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
                {/* Earnings Column */}
                <div>
                    <h3 className="text-lg font-semibold mb-2">Earnings</h3>
                    <DetailRow label="Basic Salary" value={formatCurrency(payslip.basic_salary_snapshot)} />
                    {Object.entries(payslip.allowances).map(([name, value]) => (
                        <DetailRow key={name} label={name} value={formatCurrency(value)} />
                    ))}
                    <DetailRow label="Overtime Pay" value={formatCurrency(payslip.overtime_pay)} />
                    <DetailRow label="Bonus" value={formatCurrency(payslip.bonus)} />
                </div>

                {/* Deductions Column */}
                <div>
                    <h3 className="text-lg font-semibold mb-2">Deductions</h3>
                    {Object.entries(payslip.deductions).map(([name, value]) => (
                        <DetailRow key={name} label={name} value={formatCurrency(value)} />
                    ))}
                    <DetailRow label="Unpaid Leave" value={formatCurrency(payslip.unpaid_leave_deduction)} />
                </div>
            </div>

            <Separator className="my-4" />
            
            {/* Totals Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
                <div>
                    <DetailRow label="Gross Earnings" value={formatCurrency(payslip.gross_earnings)} isBold />
                </div>
                <div>
                    <DetailRow label="Total Deductions" value={formatCurrency(payslip.total_deductions)} isBold />
                </div>
            </div>

            <div className="mt-6 bg-muted p-4 rounded-lg">
                <DetailRow label="Net Pay" value={formatCurrency(payslip.net_pay)} isBold />
            </div>
            
        </CardContent>
      </Card>
    </div>
  );
}