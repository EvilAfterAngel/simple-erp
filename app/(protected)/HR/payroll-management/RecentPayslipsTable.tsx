// C:\Users\ivo_i\Desktop\ERP\frontend\simple-erp\app\(protected)\HR\payroll-management\RecentPayslipsTable.tsx
"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Payslip } from "./types/payroll-types";
import { MONTH_NAMES } from "./types/payroll-types";

interface RecentPayslipsTableProps {
  payslips: Payslip[];
}

export function RecentPayslipsTable({ payslips }: RecentPayslipsTableProps) {
  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'default';
      case 'CANCELLED':
        return 'destructive';
      case 'GENERATED':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'GENERATED':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Employee</TableHead>
          <TableHead>Period</TableHead>
          <TableHead className="text-right">Net Pay</TableHead>
          <TableHead className="text-center">Status</TableHead>
          <TableHead>Payslip</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {payslips.map((payslip) => (
          <TableRow key={payslip.id}>
            <TableCell>{payslip.employee.full_name}</TableCell>
            <TableCell>{`${MONTH_NAMES[payslip.period.month - 1]} ${payslip.period.year}`}</TableCell>
            <TableCell className="text-right">৳{payslip.net_pay}</TableCell>
            <TableCell className="text-center">
              <Badge 
                variant={getStatusVariant(payslip.status)}
                className={getStatusColor(payslip.status)}
              >
                {payslip.status}
              </Badge>
            </TableCell>
            <TableCell>
              <Link href={`/HR/payroll-management/payslips/${payslip.id}`} className="text-blue-600 hover:underline">
                View
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}