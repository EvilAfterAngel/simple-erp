import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  Image,
} from '@react-pdf/renderer';
import { Payslip } from '../types/payroll-types';
import { formatDate, formatCurrency, safeParseFloat } from '@/lib/utils/utils';

// Register fonts if needed
Font.register({
  family: 'Roboto',
  src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf',
});

// Create styles
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontFamily: 'Roboto',
  },
  header: {
    marginBottom: 20,
    borderBottom: '1px solid #e5e7eb',
    paddingBottom: 10,
  },
  companyName: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  title: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: '#6b7280',
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#374151',
  },
  gridContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  gridItem: {
    width: '48%',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottom: '1px solid #f3f4f6',
  },
  rowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    backgroundColor: '#f9fafb',
    fontWeight: 'bold',
    marginTop: 5,
  },
  label: {
    fontSize: 11,
    color: '#6b7280',
  },
  value: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  valueAmount: {
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  amountPositive: {
    color: '#059669', // green
  },
  amountNegative: {
    color: '#dc2626', // red
  },
  amountTotal: {
    color: '#1f2937',
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f3f4f6',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottom: '1px solid #e5e7eb',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottom: '1px solid #f3f4f6',
  },
  col1: {
    width: '60%',
    fontSize: 10,
  },
  col2: {
    width: '20%',
    fontSize: 10,
    textAlign: 'center',
  },
  col3: {
    width: '20%',
    fontSize: 10,
    textAlign: 'right',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    fontSize: 8,
    color: '#9ca3af',
    textAlign: 'center',
    borderTop: '1px solid #e5e7eb',
    paddingTop: 10,
  },
});

interface PayslipPDFProps {
  payslip: Payslip;
  logoData?: {
    logoUrl?: string;
    companyName?: string;
    address?: string;
    phone?: string;
    email?: string;
  };
}

export const PayslipPDF: React.FC<PayslipPDFProps> = ({ payslip, logoData }) => {
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Calculate totals with safe parsing
  const allowances = payslip.allowances || {};
  const deductions = payslip.deductions || {};
  
  // Helper function to safely extract amount from allowance/deduction items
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

  // Calculate total allowances
  const totalAllowances = Object.values(allowances).reduce((sum: number, item: any) => 
    sum + getAmount(item), 0
  );
  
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
        {/* Header */}
        <View style={styles.header}>
          {logoData?.logoUrl && (
            <Image src={logoData.logoUrl} style={{ width: 100, height: 40, marginBottom: 10 }} />
          )}
          <Text style={styles.companyName}>{logoData?.companyName || 'Your Company Name'}</Text>
          <Text style={styles.title}>PAY SLIP</Text>
        </View>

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
          <View style={styles.gridContainer}>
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
          <View style={[styles.rowTotal, { backgroundColor: '#e0f2fe', border: '1px solid #0ea5e9' }]}>
            <Text style={[styles.label, { fontSize: 14 }]}>Net Payable Amount</Text>
            <Text style={[styles.valueAmount, { fontSize: 16, color: '#0369a1' }]}>
              {formatCurrency(netPay)}
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>This is a computer generated document and does not require a signature.</Text>
          <Text>Generated on: {formatDate(new Date())}</Text>
          {logoData?.address && <Text>{logoData.address}</Text>}
          {logoData?.phone && <Text>Phone: {logoData.phone}</Text>}
          {logoData?.email && <Text>Email: {logoData.email}</Text>}
        </View>
      </Page>
    </Document>
  );
};