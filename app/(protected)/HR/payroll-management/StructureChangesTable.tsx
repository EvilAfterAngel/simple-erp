// C:\Users\ivo_i\Desktop\ERP\frontend\simple-erp\app\(protected)\HR\payroll-management\StructureChangesTable.tsx
"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SalaryStructure } from "./types/payroll-types";

interface StructureChangesTableProps {
  changes: SalaryStructure[];
}

export function StructureChangesTable({ changes }: { changes: SalaryStructure[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Employee</TableHead>
          <TableHead>Basic Salary</TableHead>
          <TableHead>Overtime Rate</TableHead>
          <TableHead>Updated At</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {changes.map((change) => (
          <TableRow key={change.id}>
            <TableCell>{change.employee_details?.full_name || 'N/A'}</TableCell>
            <TableCell>৳{change.basic_salary}</TableCell>
            <TableCell>৳{change.calculated_overtime_rate || change.overtime_rate}/hour</TableCell>
            <TableCell>
              {change.updated_at 
                ? new Date(change.updated_at).toLocaleDateString() 
                : 'N/A'}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}