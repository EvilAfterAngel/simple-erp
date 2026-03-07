// app\(protected)\HR\payroll-management\utils\navigation.ts
'use client';

import { useRouter } from 'next/navigation';

export function usePayrollNavigation() {
  const router = useRouter();
  
  return {
    goToAllowances: () => router.push('/HR/payroll-management/allowances'),
    goToDeductions: () => router.push('/HR/payroll-management/deductions'),
    goToSalaryStructures: () => router.push('/HR/payroll-management/salary-structures'),
    goToCreateSalaryStructure: () => router.push('/HR/payroll-management/salary-structures/create'),
    goToPayslips: () => router.push('/HR/payroll-management/payslips'),
    goToGeneratePayroll: () => router.push('/HR/payroll-management/generate'),
  };
}