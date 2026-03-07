// app\(protected)\HR\payroll-management\actions\payroll-calculations.ts
import * as T from '../types/payroll-types';

// --- TAX CONSTANTS (Must match backend: payroll/utils/tax_calculator.py) ---
const EXEMPTION_THRESHOLD = 350000;
const HRA_EXEMPTION_LIMIT = 300000;
const MEDICAL_EXEMPTION_LIMIT = 120000;

/**
 * Utility to round a number to two decimal places, simulating fixed-point math.
 * @param num The number to round.
 * @returns The rounded number.
 */
const roundToTwoDecimals = (num: number): number => {
    return Math.round(num * 100) / 100;
};

/**
 * Calculates annual income tax based on Bangladeshi tax slabs, with exemptions.
 * NOTE: For production finance, use a dedicated high-precision library (e.g., decimal.js).
 */
export const calculateAnnualTaxWithExemptions = (
    annualGrossIncome: number, 
    hraAnnual: number, 
    medicalAnnual: number
): number => {
    
    // 1. Calculate Tax-Free Allowances
    const taxFreeHra = Math.min(hraAnnual, HRA_EXEMPTION_LIMIT);
    const taxFreeMedical = Math.min(medicalAnnual, MEDICAL_EXEMPTION_LIMIT);
    const totalTaxFreeAmount = taxFreeHra + taxFreeMedical;
    
    // 2. Calculate Annual Taxable Income
    let taxableIncome = annualGrossIncome - totalTaxFreeAmount;
    
    // Apply basic exemption threshold
    taxableIncome = Math.max(0, taxableIncome - EXEMPTION_THRESHOLD);
    
    let tax = 0;
    
    // Use Math.round() for intermediary financial calculations if not using a dedicated library
    taxableIncome = roundToTwoDecimals(taxableIncome); 
    
    // 3. Apply Slabs (Incremental Logic)
    
    // Slab 1: First 100,000 at 5%
    if (taxableIncome > 0) {
        const slab1 = 100000;
        const taxableSlab1 = Math.min(taxableIncome, slab1);
        tax += taxableSlab1 * 0.05;
        taxableIncome -= taxableSlab1;
    }
    
    // Slab 2: Next 300,000 at 10%
    if (taxableIncome > 0) {
        const slab2 = 300000;
        const taxableSlab2 = Math.min(taxableIncome, slab2);
        tax += taxableSlab2 * 0.10;
        taxableIncome -= taxableSlab2;
    }

    // Slab 3: Next 400,000 at 15%
    if (taxableIncome > 0) {
        const slab3 = 400000;
        const taxableSlab3 = Math.min(taxableIncome, slab3);
        tax += taxableSlab3 * 0.15;
        taxableIncome -= taxableSlab3;
    }

    // Slab 4: Next 500,000 at 20%
    if (taxableIncome > 0) {
        const slab4 = 500000;
        const taxableSlab4 = Math.min(taxableIncome, slab4);
        tax += taxableSlab4 * 0.20;
        taxableIncome -= taxableSlab4;
    }

    // Remaining amount at 25%
    if (taxableIncome > 0) {
        tax += taxableIncome * 0.25;
    }

    return roundToTwoDecimals(tax); 
};

/**
 * Calculates monthly income tax using the annual tax calculation.
 */
export const calculateMonthlyIncomeTax = (
    annualGrossIncome: number, 
    hraAnnual: number, 
    medicalAnnual: number
): number => {
    const annualTax = calculateAnnualTaxWithExemptions(annualGrossIncome, hraAnnual, medicalAnnual);
    return roundToTwoDecimals(annualTax / 12);
};

export const calculateFestivalBonus = (
    basicSalary: number,
    bonusPercentage: number,
    month: number,
    bonusMonthsString: string | undefined 
): number => {
    let isBonusMonth = false;
    if (bonusMonthsString) {
        const monthsArray = bonusMonthsString.split(',')
                                            .map(m => parseInt(m.trim()))
                                            .filter(m => !isNaN(m));
        isBonusMonth = monthsArray.includes(month);
    }
    if (!isBonusMonth) {
        return 0;
    }
    
    return roundToTwoDecimals((basicSalary * bonusPercentage) / 100);
};

export const calculatePerDaySalary = (basicSalary: number, daysInMonth: number): number => {
    return roundToTwoDecimals(basicSalary / daysInMonth);
};

export const calculateUnpaidLeaveDeduction = (
    basicSalary: number,
    daysInMonth: number,
    unpaidLeaveDays: number
): number => {
    const perDaySalary = calculatePerDaySalary(basicSalary, daysInMonth);
    return roundToTwoDecimals(perDaySalary * unpaidLeaveDays);
};

export const calculateOvertimePay = (
    overtimeHours: number,
    overtimeRate: number
): number => {
    return roundToTwoDecimals(overtimeHours * overtimeRate);
};

export const calculateAllowanceAmount = (
    basicSalary: number,
    isPercentage: boolean,
    value: number
): number => {
    if (isPercentage) {
        return roundToTwoDecimals((basicSalary * value) / 100);
    }
    return roundToTwoDecimals(value);
};

export const calculateDeductionAmount = (
    basicSalary: number,
    isPercentage: boolean,
    value: number
): number => {
    return calculateAllowanceAmount(basicSalary, isPercentage, value);
};

export const calculateGrossEarnings = (
    basicSalary: number,
    totalAllowances: number,
    overtimePay: number,
    bonus: number
): number => {
    return roundToTwoDecimals(basicSalary + totalAllowances + overtimePay + bonus);
};

export const calculateTotalDeductions = (
    totalStructuralDeductions: number,
    unpaidLeaveDeduction: number,
    incomeTax: number
): number => {
    // Note: totalStructuralDeductions should include any base deductions (PF, etc.)
    return roundToTwoDecimals(totalStructuralDeductions + unpaidLeaveDeduction + incomeTax);
};

export const calculateNetPay = (
    grossEarnings: number,
    totalDeductions: number
): number => {
    return roundToTwoDecimals(grossEarnings - totalDeductions);
};


export const getDaysInMonth = (year: number, month: number): number => {
    // Note: month is 0-indexed (Jan=0) in JavaScript Date constructor for month part,
    // but the input month (1-12) is used to find the last day of the *previous* month.
    // Use `new Date(year, month, 0).getDate()` for 1-indexed months (1=Jan)
    return new Date(year, month, 0).getDate();
};

export const numberToWords = (amount: number, language: 'en' | 'bn' = 'en'): string => {
    if (language === 'bn') {
        const formatter = new Intl.NumberFormat('bn-BD');
        return `${formatter.format(amount)} টাকা মাত্র`;
    }
    
    // Ensure accurate rounding before conversion
    amount = Math.round(amount);

    if (amount === 0) return 'zero taka only';
    
    const crore = Math.floor(amount / 10000000);
    const lakh = Math.floor((amount % 10000000) / 100000);
    const thousand = Math.floor((amount % 100000) / 1000);
    const remainder = Math.floor(amount % 1000);
    
    let words = '';
    
    if (crore > 0) {
        words += convertNumberToWords(crore) + ' crore ';
    }
    if (lakh > 0) {
        words += convertNumberToWords(lakh) + ' lakh ';
    }
    if (thousand > 0) {
        words += convertNumberToWords(thousand) + ' thousand ';
    }
    if (remainder > 0) {
        words += convertNumberToWords(remainder);
    }
    
    return words.trim() + ' taka only';
};

const convertNumberToWords = (num: number): string => {
    const units = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    
    if (num < 10) return units[num];
    if (num < 20) return teens[num - 10];
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? '-' + units[num % 10] : '');
    if (num < 1000) {
        const hundredPart = units[Math.floor(num / 100)] + ' hundred';
        const remainder = num % 100;
        return hundredPart + (remainder !== 0 ? ' and ' + convertNumberToWords(remainder) : '');
    }
    return '';
};

/**
 * Validate payroll data before generation
 */
export const validatePayrollData = (
    period: T.PayrollPeriod,
    employee: T.MinimalUser,
    salaryStructure: T.SalaryStructure | null
): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];
    
    if (period.is_locked) {
        errors.push('Payroll period is locked');
    }
    
    if (!salaryStructure) {
        errors.push('Salary structure not found for employee');
    }
    
    if (!employee.is_active) {
        errors.push('Employee is not active');
    }
    
    return {
        isValid: errors.length === 0,
        errors,
    };
};

/**
 * Calculate preview for payroll generation
 */
export const calculatePayrollPreview = (
    employee: T.MinimalUser,
    period: T.PayrollPeriod,
    salaryStructure: T.SalaryStructure,
    attendanceData: {
      presentDays: number;
      unpaidLeaveDays: number;
      overtimeHours: number;
    }
): T.PayslipPreview => {
  const basicSalary = parseFloat(String(salaryStructure.basic_salary)) || 0;
  const daysInMonth = getDaysInMonth(period.year, period.month);
  
  let hraMonthly = 0;
  let medicalMonthly = 0;
  
  // Calculate allowances
  const allowances = (salaryStructure.allowances || []).map(item => {
    const amount = calculateAllowanceAmount(
      basicSalary,
      item.is_percentage || false,
      parseFloat(String(item.value)) || 0
    );
    
    // Track HRA and Medical amounts for tax calculation
    if (item.allowance_name === 'House Rent') {
        hraMonthly = amount;
    } else if (item.allowance_name === 'Medical') {
        medicalMonthly = amount;
    }

    return {
      name: item.allowance_name || 'Allowance',
      amount: amount
    };
  });
  
  const totalAllowances = allowances.reduce((sum, item) => sum + item.amount, 0);
  
  // Calculate structural deductions (excluding income tax for now)
  const structuralDeductions = (salaryStructure.deductions || []).map(item => ({
    name: item.deduction_name || 'Deduction',
    amount: calculateDeductionAmount(
      basicSalary,
      item.is_percentage || false,
      parseFloat(String(item.value)) || 0
    )
  }));
  
  const totalStructuralDeductions = structuralDeductions.reduce((sum, item) => sum + item.amount, 0);
  
  // Calculate other components
  const overtimePay = calculateOvertimePay(
    attendanceData.overtimeHours || 0,
    parseFloat(String(salaryStructure.overtime_rate)) || 0
  );
  
const bonus = calculateFestivalBonus(
    basicSalary,
    parseFloat(String(salaryStructure.bonus_percentage)) || 100,
    period.month,
    salaryStructure.bonus_months
);
  
  const unpaidLeaveDeduction = calculateUnpaidLeaveDeduction(
    basicSalary,
    daysInMonth,
    attendanceData.unpaidLeaveDays || 0
  );
  
  // --- Income Tax Calculation (Aligned with Backend) ---
  
  const monthlyGrossIncomeEstimate = basicSalary + totalAllowances + overtimePay + bonus;
  const annualGrossIncomeEstimate = monthlyGrossIncomeEstimate * 12;
  
  const hraAnnual = hraMonthly * 12;
  const medicalAnnual = medicalMonthly * 12;

  const incomeTax = calculateMonthlyIncomeTax(
    annualGrossIncomeEstimate,
    hraAnnual,
    medicalAnnual
  );
  
  // Add income tax to deductions for display
  const allDeductions = [...structuralDeductions, { name: 'Income Tax', amount: incomeTax }];
  
  // Calculate totals
  const grossEarnings = calculateGrossEarnings(basicSalary, totalAllowances, overtimePay, bonus);
  
  // Total Deductions = Structural Deductions + Unpaid Leave Deduction + Income Tax
  const totalDeductions = calculateTotalDeductions(totalStructuralDeductions, unpaidLeaveDeduction, incomeTax);
  
  const netPay = calculateNetPay(grossEarnings, totalDeductions);
  
  return {
    employee,
    period,
    basicSalary: roundToTwoDecimals(basicSalary),
    allowances,
    deductions: allDeductions,
    overtimePay,
    bonus,
    incomeTax,
    unpaidLeaveDeduction,
    grossEarnings,
    totalDeductions,
    netPay,
    presentDays: attendanceData.presentDays,
    unpaidLeaveDays: attendanceData.unpaidLeaveDays,
    overtimeHours: attendanceData.overtimeHours,
    daysInMonth,
  };
};