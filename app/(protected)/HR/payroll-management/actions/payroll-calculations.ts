// app\(protected)\HR\payroll-management\actions\payroll-calculations.ts
import * as T from "@/app/(protected)/HR/payroll-management/types/payroll-types";
import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";

// --- TAX CONSTANTS (Must match backend: payroll/utils/tax_calculator.py) ---
const EXEMPTION_THRESHOLD = 350000;
const HRA_EXEMPTION_LIMIT = 300000;
const MEDICAL_EXEMPTION_LIMIT = 120000;

// --- PRO-RATA CONSTANTS ---
const DEFAULT_WORKING_DAYS_PER_MONTH = 26;
const DEFAULT_HOURS_PER_DAY = 8;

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
  medicalAnnual: number,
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
    tax += taxableSlab2 * 0.1;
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
    tax += taxableSlab4 * 0.2;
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
  medicalAnnual: number,
): number => {
  const annualTax = calculateAnnualTaxWithExemptions(
    annualGrossIncome,
    hraAnnual,
    medicalAnnual,
  );
  return roundToTwoDecimals(annualTax / 12);
};

export const calculateFestivalBonus = (
  basicSalary: number,
  bonusPercentage: number,
  month: number,
  bonusMonthsString: string | undefined,
): number => {
  let isBonusMonth = false;
  if (bonusMonthsString) {
    const monthsArray = bonusMonthsString
      .split(",")
      .map((m) => parseInt(m.trim()))
      .filter((m) => !isNaN(m));
    isBonusMonth = monthsArray.includes(month);
  }
  if (!isBonusMonth) {
    return 0;
  }

  return roundToTwoDecimals((basicSalary * bonusPercentage) / 100);
};

export const calculatePerDaySalary = (
  basicSalary: number,
  daysInMonth: number,
): number => {
  if (daysInMonth <= 0) return 0;
  return roundToTwoDecimals(basicSalary / daysInMonth);
};

export const calculateUnpaidLeaveDeduction = (
  basicSalary: number,
  daysInMonth: number,
  unpaidLeaveDays: number,
): number => {
  const perDaySalary = calculatePerDaySalary(basicSalary, daysInMonth);
  return roundToTwoDecimals(perDaySalary * unpaidLeaveDays);
};

export const calculateHourlyRate = (
  basicSalary: number,
  workingDaysPerMonth: number,
  hoursPerDay: number,
): number => {
  const monthlyHours = workingDaysPerMonth * hoursPerDay;
  if (monthlyHours <= 0) return 0;
  return roundToTwoDecimals(basicSalary / monthlyHours);
};

export const calculateOvertimeRate = (
  hourlyRate: number,
  overtimeMultiplier: number,
): number => {
  return roundToTwoDecimals(hourlyRate * overtimeMultiplier);
};

export const calculateOvertimePay = (
  overtimeHours: number,
  overtimeRate: number,
): number => {
  return roundToTwoDecimals(overtimeHours * overtimeRate);
};

export const calculateShortageDeduction = (
  shortageHours: number,
  hourlyRate: number,
): number => {
  return roundToTwoDecimals(shortageHours * hourlyRate);
};

export const calculateProRatedSalary = (
  basicSalary: number,
  activeDaysInPeriod: number,
  daysInMonth: number,
): number => {
  const ratio = activeDaysInPeriod / daysInMonth;
  return roundToTwoDecimals(basicSalary * ratio);
};

export const calculateAllowanceAmount = (
  basicSalary: number,
  isPercentage: boolean,
  value: number,
  proRateRatio: number = 1,
): number => {
  let amount = 0;
  if (isPercentage) {
    amount = (basicSalary * value) / 100;
  } else {
    amount = value;
  }
  // Apply pro-rata scaling for fixed allowances
  if (!isPercentage) {
    amount = amount * proRateRatio;
  }
  return roundToTwoDecimals(amount);
};

export const calculateDeductionAmount = (
  basicSalary: number,
  isPercentage: boolean,
  value: number,
  proRateRatio: number = 1,
): number => {
  return calculateAllowanceAmount(
    basicSalary,
    isPercentage,
    value,
    proRateRatio,
  );
};

export const calculateGrossEarnings = (
  basicSalary: number,
  totalAllowances: number,
  overtimePay: number,
  bonus: number,
): number => {
  return roundToTwoDecimals(
    basicSalary + totalAllowances + overtimePay + bonus,
  );
};

export const calculateTotalDeductions = (
  totalStructuralDeductions: number,
  unpaidLeaveDeduction: number,
  shortageDeduction: number,
  incomeTax: number,
): number => {
  // Note: totalStructuralDeductions should include any base deductions (PF, etc.)
  return roundToTwoDecimals(
    totalStructuralDeductions +
      unpaidLeaveDeduction +
      shortageDeduction +
      incomeTax,
  );
};

export const calculateNetPay = (
  grossEarnings: number,
  totalDeductions: number,
): number => {
  return roundToTwoDecimals(grossEarnings - totalDeductions);
};

export const getDaysInMonth = (year: number, month: number): number => {
  // Note: month is 0-indexed (Jan=0) in JavaScript Date constructor for month part,
  // but the input month (1-12) is used to find the last day of the *previous* month.
  // Use `new Date(year, month, 0).getDate()` for 1-indexed months (1=Jan)
  return new Date(year, month, 0).getDate();
};

export const numberToWords = (
  amount: number,
  language: "en" | "bn" = "en",
): string => {
  if (language === "bn") {
    const formatter = new Intl.NumberFormat("bn-BD");
    return `${formatter.format(amount)} টাকা মাত্র`;
  }

  // Ensure accurate rounding before conversion
  amount = Math.round(amount);

  if (amount === 0) return "zero taka only";

  const crore = Math.floor(amount / 10000000);
  const lakh = Math.floor((amount % 10000000) / 100000);
  const thousand = Math.floor((amount % 100000) / 1000);
  const remainder = Math.floor(amount % 1000);

  let words = "";

  if (crore > 0) {
    words += convertNumberToWords(crore) + " crore ";
  }
  if (lakh > 0) {
    words += convertNumberToWords(lakh) + " lakh ";
  }
  if (thousand > 0) {
    words += convertNumberToWords(thousand) + " thousand ";
  }
  if (remainder > 0) {
    words += convertNumberToWords(remainder);
  }

  return words.trim() + " taka only";
};

const convertNumberToWords = (num: number): string => {
  const units = [
    "",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
  ];
  const teens = [
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen",
  ];
  const tens = [
    "",
    "",
    "twenty",
    "thirty",
    "forty",
    "fifty",
    "sixty",
    "seventy",
    "eighty",
    "ninety",
  ];

  if (num < 10) return units[num];
  if (num < 20) return teens[num - 10];
  if (num < 100)
    return (
      tens[Math.floor(num / 10)] + (num % 10 !== 0 ? "-" + units[num % 10] : "")
    );
  if (num < 1000) {
    const hundredPart = units[Math.floor(num / 100)] + " hundred";
    const remainder = num % 100;
    return (
      hundredPart +
      (remainder !== 0 ? " and " + convertNumberToWords(remainder) : "")
    );
  }
  return "";
};

/**
 * Validate payroll data before generation
 */
export const validatePayrollData = (
  period: T.PayrollPeriod,
  employee: MinimalUser,
  salaryStructure: T.SalaryStructure | null,
): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (period.is_locked) {
    errors.push("Payroll period is locked");
  }

  if (!salaryStructure) {
    errors.push("Salary structure not found for employee");
  } else if (!salaryStructure.is_active) {
    errors.push("Salary structure is inactive");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Calculate preview for payroll generation with pro-rata support
 */
export const calculatePayrollPreview = (
  employee: MinimalUser,
  period: T.PayrollPeriod,
  salaryStructure: T.SalaryStructure,
  attendanceData: {
    presentDays: number;
    unpaidLeaveDays: number;
    overtimeHours: number;
    shortageHours?: number;
    activeDaysInPeriod?: number;
    isProRated?: boolean;
  },
): T.PayslipPreview => {
  const basicSalary = parseFloat(String(salaryStructure.basic_salary)) || 0;
  const daysInMonth = getDaysInMonth(period.year, period.month);

  // Calculate pro-rata ratio if applicable
  const activeDaysInPeriod = attendanceData.activeDaysInPeriod || daysInMonth;
  const isProRated =
    attendanceData.isProRated || activeDaysInPeriod < daysInMonth;
  const proRateRatio = activeDaysInPeriod / daysInMonth;

  // Pro-rated basic salary
  const proRatedBasicSalary = isProRated
    ? calculateProRatedSalary(basicSalary, activeDaysInPeriod, daysInMonth)
    : basicSalary;

  // Get working days and hours from structure
  const workingDaysPerMonth =
    salaryStructure.working_days_per_month || DEFAULT_WORKING_DAYS_PER_MONTH;
  const hoursPerDay =
    parseFloat(String(salaryStructure.hours_per_day)) || DEFAULT_HOURS_PER_DAY;

  // Calculate hourly and overtime rates
  const hourlyRate = calculateHourlyRate(
    proRatedBasicSalary,
    workingDaysPerMonth,
    hoursPerDay,
  );
  const overtimeMultiplier =
    parseFloat(String(salaryStructure.overtime_multiplier)) || 1.5;
  const overtimeRate = salaryStructure.overtime_rate
    ? parseFloat(String(salaryStructure.overtime_rate))
    : calculateOvertimeRate(hourlyRate, overtimeMultiplier);

  let hraMonthly = 0;
  let medicalMonthly = 0;

  // Calculate allowances (with pro-rata for fixed allowances)
  const allowances = (salaryStructure.allowances || []).map((item) => {
    const amount = calculateAllowanceAmount(
      proRatedBasicSalary,
      item.is_percentage || false,
      parseFloat(String(item.value)) || 0,
      proRateRatio,
    );

    // Track HRA and Medical amounts for tax calculation
    if (item.allowance_name?.toLowerCase().includes("house rent")) {
      hraMonthly = amount;
    } else if (item.allowance_name?.toLowerCase().includes("medical")) {
      medicalMonthly = amount;
    }

    return {
      name: item.allowance_name || "Allowance",
      amount: amount,
      rule_description: `${item.value} ${item.is_percentage ? "%" : "Fixed"}${isProRated && !item.is_percentage ? " (Pro-rated)" : ""}`,
    };
  });

  const totalAllowances = allowances.reduce(
    (sum, item) => sum + item.amount,
    0,
  );

  // Calculate structural deductions (with pro-rata for fixed deductions)
  const structuralDeductions = (salaryStructure.deductions || []).map(
    (item) => ({
      name: item.deduction_name || "Deduction",
      amount: calculateDeductionAmount(
        proRatedBasicSalary,
        item.is_percentage || false,
        parseFloat(String(item.value)) || 0,
        proRateRatio,
      ),
      rule_description: `${item.value} ${item.is_percentage ? "%" : "Fixed"}${isProRated && !item.is_percentage ? " (Pro-rated)" : ""}`,
    }),
  );

  const totalStructuralDeductions = structuralDeductions.reduce(
    (sum, item) => sum + item.amount,
    0,
  );

  // Calculate other components
  const overtimePay = calculateOvertimePay(
    attendanceData.overtimeHours || 0,
    overtimeRate,
  );

  const shortageHours = attendanceData.shortageHours || 0;
  const shortageDeduction = calculateShortageDeduction(
    shortageHours,
    hourlyRate,
  );

  const bonus = calculateFestivalBonus(
    proRatedBasicSalary,
    parseFloat(String(salaryStructure.bonus_percentage)) || 100,
    period.month,
    salaryStructure.bonus_months,
  );

  const unpaidLeaveDeduction = calculateUnpaidLeaveDeduction(
    proRatedBasicSalary,
    daysInMonth,
    attendanceData.unpaidLeaveDays || 0,
  );

  // --- Income Tax Calculation (Aligned with Backend) ---
  const monthlyGrossIncomeEstimate =
    proRatedBasicSalary + totalAllowances + overtimePay + bonus;
  const annualGrossIncomeEstimate = monthlyGrossIncomeEstimate * 12;

  const hraAnnual = hraMonthly * 12;
  const medicalAnnual = medicalMonthly * 12;

  const incomeTax = calculateMonthlyIncomeTax(
    annualGrossIncomeEstimate,
    hraAnnual,
    medicalAnnual,
  );

  // Add shortage deduction and income tax to deductions for display
  const allDeductions = [
    ...structuralDeductions,
    ...(shortageDeduction > 0
      ? [
          {
            name: "Shortage Hours",
            amount: shortageDeduction,
            rule_description: `${shortageHours} hours @ ${hourlyRate}/hr`,
          },
        ]
      : []),
    { name: "Income Tax", amount: incomeTax, rule_description: "Estimate" },
  ];

  // Calculate totals
  const grossEarnings = calculateGrossEarnings(
    proRatedBasicSalary,
    totalAllowances,
    overtimePay,
    bonus,
  );

  // Total Deductions = Structural Deductions + Unpaid Leave + Shortage + Income Tax
  const totalDeductions = calculateTotalDeductions(
    totalStructuralDeductions,
    unpaidLeaveDeduction,
    shortageDeduction,
    incomeTax,
  );

  const netPay = calculateNetPay(grossEarnings, totalDeductions);

  return {
    employee,
    period,
    basicSalary: roundToTwoDecimals(proRatedBasicSalary),
    allowances,
    deductions: allDeductions,
    overtimePay,
    bonus,
    incomeTax,
    unpaidLeaveDeduction,
    shortageDeduction,
    grossEarnings,
    totalDeductions,
    netPay,
    presentDays: attendanceData.presentDays,
    unpaidLeaveDays: attendanceData.unpaidLeaveDays,
    overtimeHours: attendanceData.overtimeHours,
    shortageHours: shortageHours,
    daysInMonth,
    hourlyRate,
    overtimeRate,
    isProRated,
    activeDaysInPeriod,
  };
};

/**
 * Calculate overtime configuration based on salary structure
 */
export const calculateOvertimeConfiguration = (
  salaryStructure: T.SalaryStructure,
): T.OvertimeConfiguration => {
  const basicSalary = parseFloat(String(salaryStructure.basic_salary)) || 0;
  const workingDaysPerMonth =
    salaryStructure.working_days_per_month || DEFAULT_WORKING_DAYS_PER_MONTH;
  const hoursPerDay =
    parseFloat(String(salaryStructure.hours_per_day)) || DEFAULT_HOURS_PER_DAY;
  const overtimeMultiplier =
    parseFloat(String(salaryStructure.overtime_multiplier)) || 1.5;

  const calculatedHourlyRate = calculateHourlyRate(
    basicSalary,
    workingDaysPerMonth,
    hoursPerDay,
  );
  const calculatedOvertimeRate = calculateOvertimeRate(
    calculatedHourlyRate,
    overtimeMultiplier,
  );

  const overtimeRate = salaryStructure.overtime_rate
    ? parseFloat(String(salaryStructure.overtime_rate))
    : calculatedOvertimeRate;

  return {
    working_days_per_month: workingDaysPerMonth,
    hours_per_day: hoursPerDay,
    overtime_multiplier: overtimeMultiplier,
    overtime_rate: salaryStructure.overtime_rate
      ? parseFloat(String(salaryStructure.overtime_rate))
      : null,
    calculated_hourly_rate: calculatedHourlyRate,
    calculated_overtime_rate: calculatedOvertimeRate,
    is_auto_calculated: !salaryStructure.overtime_rate,
  };
};

/**
 * Validate salary structure fields
 */
export const validateSalaryStructure = (
  structure: Partial<T.SalaryStructure>,
): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  const basicSalary = parseFloat(String(structure.basic_salary));
  if (isNaN(basicSalary) || basicSalary < T.MIN_BASIC_SALARY) {
    errors.push(T.VALIDATION_MESSAGES.MIN_SALARY);
  }
  if (basicSalary > T.MAX_BASIC_SALARY) {
    errors.push(T.VALIDATION_MESSAGES.MAX_SALARY);
  }

  const overtimeRate = structure.overtime_rate
    ? parseFloat(String(structure.overtime_rate))
    : null;
  if (
    overtimeRate !== null &&
    (overtimeRate < T.MIN_OVERTIME_RATE || overtimeRate > T.MAX_OVERTIME_RATE)
  ) {
    errors.push(T.VALIDATION_MESSAGES.MIN_OVERTIME);
  }

  const overtimeMultiplier = parseFloat(String(structure.overtime_multiplier));
  if (
    isNaN(overtimeMultiplier) ||
    overtimeMultiplier < T.MIN_OVERTIME_MULTIPLIER
  ) {
    errors.push(T.VALIDATION_MESSAGES.MIN_MULTIPLIER);
  }

  const workingDays = structure.working_days_per_month;
  if (
    workingDays &&
    (workingDays < T.MIN_WORKING_DAYS || workingDays > T.MAX_WORKING_DAYS)
  ) {
    errors.push(T.VALIDATION_MESSAGES.MIN_WORKING_DAYS);
  }

  const hoursPerDay = parseFloat(String(structure.hours_per_day));
  if (
    isNaN(hoursPerDay) ||
    hoursPerDay < T.MIN_HOURS_PER_DAY ||
    hoursPerDay > T.MAX_HOURS_PER_DAY
  ) {
    errors.push(T.VALIDATION_MESSAGES.MIN_HOURS);
  }

  const bonusPercentage = parseFloat(String(structure.bonus_percentage));
  if (
    isNaN(bonusPercentage) ||
    bonusPercentage < T.MIN_BONUS_PERCENTAGE ||
    bonusPercentage > T.MAX_BONUS_PERCENTAGE
  ) {
    errors.push(T.VALIDATION_MESSAGES.MIN_BONUS);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};
