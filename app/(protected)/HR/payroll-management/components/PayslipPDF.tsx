import React from 'react';
import { Document, Page, Text, View, Image } from '@react-pdf/renderer';
import { Payslip } from '../types/payroll-types';
import { formatDate, formatCurrency, safeParseFloat } from '@/lib/utils/utils';
import { styles } from './payslip.styles';
import { Organization } from "@/app/(protected)/Settings/organization/types/organization";
import { User } from '@/types/user';


interface PayslipPDFProps {
  payslip: Payslip;
  companyDetails: Organization | null;
  user: User | null;
}

export const PayslipPDF: React.FC<PayslipPDFProps> = ({ 
  payslip, 
  companyDetails,
  user 
}) => {
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  const getLogoUrl = () => {
    if (!companyDetails?.logo) return null;
    
    // If it's already a full URL, use it directly
    if (companyDetails.logo.startsWith('http')) {
      return companyDetails.logo;
    }
    
    // Otherwise, construct the URL using your API_MEDIA_URL or NEXT_PUBLIC_API_URL
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const cleanPath = companyDetails.logo.startsWith('/') ? companyDetails.logo : `/${companyDetails.logo}`;
    
    // Try different possible media paths
    const possiblePaths = [
      `${cleanBase}${cleanPath}`,
      `${cleanBase}/media${cleanPath}`,
      `${cleanBase}/uploads${cleanPath}`,
    ];
    
    // For now, return the first format that matches your API_MEDIA_URL pattern
    // In your CashInHand print component, you used API_MEDIA_URL which might be different
    return `${cleanBase}${cleanPath}`;
  };

  const logoUrl = getLogoUrl();
  const phoneNumber = user?.branch?.phone_number || companyDetails?.phone || 'N/A';
  const address = user?.branch?.name || companyDetails?.address || 'N/A';
  const companyName = companyDetails?.name || 'N/A';
  const allowances = payslip.allowances || {};
  const deductions = payslip.deductions || {};
  
  const getAmount = (item: any): number => {
    if (!item) return 0;
    if (typeof item === 'object' && 'amount' in item) {
      return safeParseFloat(item.amount);
    }
    if (typeof item === 'string') {
      return safeParseFloat(item);
    }
    if (typeof item === 'number') {
      return item;
    }
    return 0;
  };

  // Calculate total deductions
  const totalDeductions = Object.values(deductions).reduce((sum: number, item: any) => 
    sum + getAmount(item), 0
  ) + safeParseFloat(payslip.unpaid_leave_deduction);

  // Parse values with safeParseFloat
  const basicSalary = safeParseFloat(payslip.basic_salary_snapshot);
  const overtimePay = safeParseFloat(payslip.overtime_pay);
  const bonus = safeParseFloat(payslip.bonus);
  const grossEarnings = safeParseFloat(payslip.gross_earnings);
  const netPay = safeParseFloat(payslip.net_pay);
  const unpaidLeaveDeduction = safeParseFloat(payslip.unpaid_leave_deduction);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            {logoUrl ? (
              <Image 
                src={logoUrl} 
                style={styles.logo}
                cache={false}
              />
            ) : (
              <View style={[styles.logo, { justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ fontSize: 10, color: '#999' }}>Company Logo</Text>
              </View>
            )}
          </View>

          <View style={styles.companyDetailsRight}>
            <Text style={styles.companyNameTextRight}>
              {companyDetails?.name || 'Company Name'}
            </Text>
            
            <Text style={styles.companyDetailTextRight}>
              Phone: {companyDetails?.phone || 'N/A'}
            </Text>
            
            <Text style={styles.companyDetailTextRight}>
              Address: {companyDetails?.address || 'N/A'}
            </Text>
          </View>
        </View>

        {/* Report Title */}
        <Text style={styles.reportTitle}>PAY SLIP</Text>

        {/* Employee & Period Info */}
        <View style={styles.gridContainer}>
          <View style={styles.gridItem}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Employee Information</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Employee Name:</Text>
                <Text style={styles.value}>{payslip.employee.full_name}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Employee ID:</Text>
                <Text style={styles.value}>{payslip.employee.emp_id}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Department:</Text>
                <Text style={styles.value}>
                  {typeof payslip.employee.department === 'object' 
                    ? (payslip.employee.department as any)?.department_name || ''
                    : payslip.employee.department || 'N/A'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.gridItem}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Payroll Period</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Period:</Text>
                <Text style={styles.value}>
                  {MONTH_NAMES[payslip.period.month - 1]} {payslip.period.year}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Payment Date:</Text>
                <Text style={styles.value}>
                  {payslip.payment_date ? formatDate(payslip.payment_date) : 'Pending'}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Status:</Text>
                <Text style={styles.value}>
                  {payslip.status}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Attendance Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Attendance Summary</Text>
          <View style={styles.attendanceGrid}>
            <View style={styles.row}>
              <Text style={styles.label}>Total Working Days:</Text>
              <Text style={styles.value}>{payslip.total_working_days || 0}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Present Days:</Text>
              <Text style={styles.value}>{payslip.present_days || 0}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Unpaid Leave Days:</Text>
              <Text style={styles.value}>{payslip.unpaid_leave_days || 0}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Overtime Hours:</Text>
              <Text style={styles.value}>{payslip.overtime_hours || 0}</Text>
            </View>
          </View>
        </View>

        {/* Earnings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Earnings & Allowances</Text>
          <View style={styles.tableHeader}>
            <Text style={styles.col1}>Description</Text>
            <Text style={styles.col2}>Type</Text>
            <Text style={styles.col3}>Amount (BDT)</Text>
          </View>

          {/* Basic Salary */}
          <View style={styles.tableRow}>
            <Text style={styles.col1}>Basic Salary</Text>
            <Text style={styles.col2}>Fixed</Text>
            <Text style={[styles.col3, styles.amountPositive]}>
              {formatCurrency(basicSalary)}
            </Text>
          </View>

          {/* Overtime */}
          {overtimePay > 0 && (
            <View style={styles.tableRow}>
              <Text style={styles.col1}>Overtime Pay</Text>
              <Text style={styles.col2}>
                {payslip.overtime_hours} hours
              </Text>
              <Text style={[styles.col3, styles.amountPositive]}>
                {formatCurrency(overtimePay)}
              </Text>
            </View>
          )}

          {/* Bonus */}
          {bonus > 0 && (
            <View style={styles.tableRow}>
              <Text style={styles.col1}>Festival Bonus</Text>
              <Text style={styles.col2}>Bonus</Text>
              <Text style={[styles.col3, styles.amountPositive]}>
                {formatCurrency(bonus)}
              </Text>
            </View>
          )}

          {/* Allowances */}
          {Object.entries(allowances).map(([key, allowance]: [string, any]) => {
            const amount = getAmount(allowance);
            const isPercentage = allowance?.is_percentage;
            const ruleValue = allowance?.rule_value || '';
            
            return (
              <View key={key} style={styles.tableRow}>
                <Text style={styles.col1}>{key}</Text>
                <Text style={styles.col2}>
                  {isPercentage ? `${ruleValue}%` : 'Fixed'}
                </Text>
                <Text style={[styles.col3, styles.amountPositive]}>
                  {formatCurrency(amount)}
                </Text>
              </View>
            );
          })}

          {/* Total Earnings */}
          <View style={styles.rowTotal}>
            <Text style={styles.label}>Total Earnings</Text>
            <Text style={[styles.valueAmount, styles.amountTotal]}>
              {formatCurrency(grossEarnings)}
            </Text>
          </View>
        </View>

        {/* Deductions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Deductions</Text>
          <View style={styles.tableHeader}>
            <Text style={styles.col1}>Description</Text>
            <Text style={styles.col2}>Type</Text>
            <Text style={styles.col3}>Amount (BDT)</Text>
          </View>

          {/* Income Tax */}
          {deductions.Income_Tax && (
            <View style={styles.tableRow}>
              <Text style={styles.col1}>Income Tax</Text>
              <Text style={styles.col2}>Tax</Text>
              <Text style={[styles.col3, styles.amountNegative]}>
                - {formatCurrency(getAmount(deductions.Income_Tax))}
              </Text>
            </View>
          )}

          {/* Provident Fund */}
          {deductions.Provident_Fund && (
            <View style={styles.tableRow}>
              <Text style={styles.col1}>Provident Fund</Text>
              <Text style={styles.col2}>Deduction</Text>
              <Text style={[styles.col3, styles.amountNegative]}>
                - {formatCurrency(getAmount(deductions.Provident_Fund))}
              </Text>
            </View>
          )}

          {/* Other Deductions */}
          {Object.entries(deductions)
            .filter(([key]) => !['Income_Tax', 'Provident_Fund'].includes(key))
            .map(([key, deduction]: [string, any]) => {
              const amount = getAmount(deduction);
              const isPercentage = deduction?.is_percentage;
              const ruleValue = deduction?.rule_value || '';
              
              return (
                <View key={key} style={styles.tableRow}>
                  <Text style={styles.col1}>{key.replace('_', ' ')}</Text>
                  <Text style={styles.col2}>
                    {isPercentage ? `${ruleValue}%` : 'Fixed'}
                  </Text>
                  <Text style={[styles.col3, styles.amountNegative]}>
                    - {formatCurrency(amount)}
                  </Text>
                </View>
              );
            })}

          {/* Unpaid Leave Deduction */}
          {unpaidLeaveDeduction > 0 && (
            <View style={styles.tableRow}>
              <Text style={styles.col1}>Unpaid Leave Deduction</Text>
              <Text style={styles.col2}>
                {payslip.unpaid_leave_days} days
              </Text>
              <Text style={[styles.col3, styles.amountNegative]}>
                - {formatCurrency(unpaidLeaveDeduction)}
              </Text>
            </View>
          )}

          {/* Total Deductions */}
          <View style={styles.rowTotal}>
            <Text style={styles.label}>Total Deductions</Text>
            <Text style={[styles.valueAmount, styles.amountTotal]}>
              - {formatCurrency(totalDeductions)}
            </Text>
          </View>
        </View>

        {/* Net Pay Summary */}
        <View style={[styles.section, { marginTop: 20 }]}>
          <View style={[styles.rowTotal, styles.netPayRow]}>
            <Text style={[styles.label, styles.netPayLabel]}>Net Payable Amount</Text>
            <Text style={[styles.valueAmount, styles.netPayAmount]}>
              {formatCurrency(netPay)}
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
};