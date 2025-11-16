// app/Sale/payment-receipts/components/RefundReceiptPDF.tsx
"use client";

import { Document, Page, Text, View, StyleSheet, Svg, Path, Circle } from '@react-pdf/renderer';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import type { HydratedRefundReceipt } from '../actions/refundreceiptsactions';
import { CompanyLogo } from '@/app/(protected)/PrintData/componentsforprint/CompanyLogo';
import type { LogoData as TLogoData } from '@/app/(protected)/PrintData/types';
import { numberToWords } from '@/lib/utils/formatters';

// --- COMPLETE STYLES ---
const BORDER_COLOR = '#e0e0e0';
const ACCENT_COLOR_LIGHT = '#f0f0f0';
const SECONDARY_TEXT_COLOR = '#555';
const REFUND_COLOR = '#dc2626'; // Red for Refund-specific elements
const WARNING_COLOR = '#dc2626'; // Red for Payables/Dues

const styles = StyleSheet.create({
  page: {
    padding: 20,
    paddingTop: 20,
    fontFamily: 'Helvetica',
    backgroundColor: '#ffffff'
  },
  
  // Header Section
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 25,
    paddingBottom: 10,
    borderBottom: `1pt solid #000`
  },
  companyInfo: {
    flex: 1,
    alignItems: 'flex-end',
  },
  companyName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  companyDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  companyDetails: {
    fontSize: 9,
    color: SECONDARY_TEXT_COLOR,
  },
  iconStyle: {
    width: 9,
    height: 9,
    marginRight: 4,
    color: SECONDARY_TEXT_COLOR,
  },

  // Title Section
  titleSection: {
    alignItems: 'center',
    marginBottom: 15,
    borderRadius: 4
  },
  titleText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: REFUND_COLOR,
    marginBottom: 4
  },
  subtitleText: {
    fontSize: 10,
    color: REFUND_COLOR,
    textTransform: 'uppercase'
  },

  // Details Grid
  detailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 15,
    paddingBottom: 10,
    borderBottom: `1pt solid ${BORDER_COLOR}`
  },
  detailsColumn: {
    flex: 1,
    borderRadius: 4
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 4,
    fontSize: 9
  },
  detailLabel: {
    fontWeight: 'bold',
    width: 90,
    color: '#333'
  },
  detailValue: {
    flex: 1,
    color: SECONDARY_TEXT_COLOR,
    fontWeight: 'normal'
  },

  // Section Titles
  sectionTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#000',
    textTransform: 'uppercase',
    paddingBottom: 2,
    borderBottom: `1pt solid ${BORDER_COLOR}`
  },

  // Tables
  tableContainer: {
    marginBottom: 10,
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 3,
    overflow: 'hidden'
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: `1pt solid ${BORDER_COLOR}`
  },
  tableHeader: {
    backgroundColor: ACCENT_COLOR_LIGHT,
    fontWeight: 'bold',
    fontSize: 9,
    color: '#000'
  },
  tableCell: {
    padding: 6,
    fontSize: 9,
    borderRight: `1pt solid ${BORDER_COLOR}`
  },
  tableCellLast: {
    borderRightWidth: 0
  },

  // Column widths for invoice table
  colSl: { width: '12%', textAlign: 'center' },
  colInvoiceNumber: { width: '30%' },
  colBranchName: { width: '30%' },
  colInvoiceTotal: { width: '28%', textAlign: 'right' },

  // Summary Section (for side by side layout)
  summarySection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
  },
  
  // Payment Method Card
  paymentMethodCard: {
    width: '55%',
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 3
  },
  
  // Financial Summary Card
  paymentSummaryCard: {
    width: '40%',
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 3
  },
  
  // Card Styles
  cardHeader: {
    backgroundColor: ACCENT_COLOR_LIGHT,
    fontWeight: 'bold',
    fontSize: 10,
    color: '#000',
    padding: 6,
    borderBottom: `1pt solid ${BORDER_COLOR}`
  },
  cardRow: {
    flexDirection: 'row',
    padding: 6,
    borderBottom: `1pt solid ${BORDER_COLOR}`,
    fontSize: 9,
  },
  cardRowLast: {
    borderBottomWidth: 0,
  },
  cardLabel: {
    color: SECONDARY_TEXT_COLOR, // Default light grey text
    width: '60%'
  },
  cardValue: {
    color: '#000',
    width: '40%',
    fontWeight: 'bold',
    textAlign: 'right'
  },
  
  // In Words Box
  inWordsBox: {
    border: `1pt solid ${BORDER_COLOR}`,
    padding: 8,
    marginBottom: 5,
    borderRadius: 3,
  },
  inWordsText: {
    fontSize: 9,
    color: SECONDARY_TEXT_COLOR,
  },

  // Notes Section
  notesSection: {
    marginTop: 15,
    padding: 8,
    borderRadius: 4
  },
  notesText: {
    fontSize: 9,
    color: SECONDARY_TEXT_COLOR,
    lineHeight: 1.4
  },

  // Signature Section
  signatureSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 70,
    paddingTop: 3,
  },
  signatureBlock: {
    width: '48%',
    borderTop: '1pt dashed #999',
    paddingTop: 5,
    paddingBottom: 5,
  },
  signatureText: { 
    fontSize: 9, 
    textAlign: 'center', 
    marginTop: 3,
    color: SECONDARY_TEXT_COLOR,
    textTransform: 'uppercase'
  },
  
  // Footer
  fixedFooter: {
    position: 'absolute',
    bottom: 15,
    left: 20,
    right: 20,
    borderTop: `1pt solid ${BORDER_COLOR}`,
    paddingTop: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  pageNumber: {
    fontSize: 8,
    color: SECONDARY_TEXT_COLOR
  }
});

// --- ICON COMPONENTS ---
const PhoneIcon = ({ style }: { style?: any }) => (
  <Svg style={style} viewBox="0 0 24 24">
    <Path
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"
    />
  </Svg>
);

const MapPinMinusIcon = ({ style }: { style?: any }) => (
  <Svg style={style} viewBox="0 0 24 24">
    <Path
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M18.977 14C19.6 12.701 20 11.343 20 10a8 8 0 0 0-16 0c0 4.993 5.539 10.193 7.399 11.799a1 1 0 0 0 1.202 0 32 32 0 0 0 .824-.738"
    />
    <Circle
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      cx="12"
      cy="10"
      r="3"
    />
    <Path
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16 18h6"
    />
  </Svg>
);

// --- INVOICE SUMMARY TABLE COMPONENT ---
const InvoiceSummaryTable: React.FC<{ invoiceDetails: HydratedRefundReceipt['invoice_details'] }> = ({ invoiceDetails }) => {
  if (!invoiceDetails) return null;
  const branchName = invoiceDetails.branch?.name ?? 'N/A';
  return (
    <View style={styles.tableContainer}>
      <View style={[styles.tableRow, styles.tableHeader]}>
        <Text style={[styles.tableCell, styles.colSl]}>#</Text>
        <Text style={[styles.tableCell, styles.colInvoiceNumber]}>Invoice Number</Text>
        <Text style={[styles.tableCell, styles.colBranchName]}>Branch</Text>
        <Text style={[styles.tableCell, styles.colInvoiceTotal, styles.tableCellLast]}>Total Amount</Text>
      </View>
      <View style={[styles.tableRow, { borderBottomWidth: 0 }]}>
        <Text style={[styles.tableCell, styles.colSl]}>1</Text>
        <Text style={[styles.tableCell, styles.colInvoiceNumber]}>{invoiceDetails.invoice_number}</Text>
        <Text style={[styles.tableCell, styles.colBranchName]}>{branchName}</Text>
        <Text style={[styles.tableCell, styles.colInvoiceTotal, styles.tableCellLast]}>{formatCurrency(invoiceDetails.adjusted_total_amount)}</Text>
      </View>
    </View>
  );
};

// --- HELPER FUNCTIONS ---
const extractName = (str: string) => str.split(' (')[0];

const formatAccountDetails = (accountDetails: any) => {
  if (!accountDetails) return 'N/A';
  const { type, details } = accountDetails;
  switch (type) {
    case 'Bank Account': return details.bank_details?.name || details.account_name;
    case 'Cash Account': return details.account_name;
    case 'MFS Account': default: return details.account_name;
  }
};

const DetailRow = ({ label, value }: { label: string; value: string | null }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}:</Text>
    <Text style={styles.detailValue}>{value || 'N/A'}</Text>
  </View>
);

// --- REFUND-SPECIFIC COMPONENTS ---
const FinancialSummaryCardForRefund: React.FC<{
  originalAmount: string;
  refundAmount: string;
  refundMethod: string;
}> = ({ originalAmount, refundAmount, refundMethod }) => {
  const refundAmountValue = parseFloat(refundAmount);
  const isPositiveRefund = refundAmountValue > 0;

  return (
    <View style={styles.paymentSummaryCard}>
      <View style={styles.cardHeader}><Text>Refund Summary</Text></View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Original Amount:</Text>
        <Text style={styles.cardValue}>{formatCurrency(originalAmount)}</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Refund Amount:</Text>
        <Text style={[styles.cardValue, { color: REFUND_COLOR }]}>{formatCurrency(refundAmount)}</Text>
      </View>
      <View style={[styles.cardRow, styles.cardRowLast]}>
        <Text style={[styles.cardLabel, { fontWeight: 'bold', color: '#000' }]}>Refund Method:</Text>
        <Text style={[styles.cardValue, { fontWeight: 'bold' }]}>
          {refundMethod?.charAt(0).toUpperCase() + refundMethod?.slice(1) || 'N/A'}
        </Text>
      </View>
    </View>
  );
};

const RefundMethodCard: React.FC<{
  amountInWords: string;
  refundType: string;
  refundMethod: string;
  issuedAt: string;
}> = ({ amountInWords, refundType, refundMethod, issuedAt }) => (
  <View style={styles.paymentMethodCard}>
    <View style={styles.cardHeader}><Text>Refund Details</Text></View>
    
    {/* In Words Section */}
    <View style={styles.inWordsBox}>
      <Text style={styles.inWordsText}>In Words: {amountInWords}</Text>
    </View>
    
    {/* Refund Details */}
    <View style={styles.cardRow}>
      <Text style={styles.cardLabel}>Refund Type:</Text>
      <Text style={styles.cardValue}>{refundType || 'N/A'}</Text>
    </View>
    <View style={styles.cardRow}>
      <Text style={styles.cardLabel}>Method:</Text>
      <Text style={styles.cardValue}>
        {refundMethod?.charAt(0).toUpperCase() + refundMethod?.slice(1) || 'N/A'}
      </Text>
    </View>
    <View style={[styles.cardRow, styles.cardRowLast]}>
      <Text style={styles.cardLabel}>Issued At:</Text>
      <Text style={styles.cardValue}>{issuedAt}</Text>
    </View>
  </View>
);

// --- MAIN REFUND PDF COMPONENT ---
interface RefundReceiptPDFProps {
  receipt: HydratedRefundReceipt;
  logoData: TLogoData | null;
}

export const RefundReceiptPDF = ({ receipt, logoData }: RefundReceiptPDFProps) => {
  const noteLines = receipt.notes ? receipt.notes.split(/\r\n|\r|\n/g) : [];

  const detailedCustomer = receipt.invoice_details?.customer;
  const detailedBranch = receipt.invoice_details?.branch;
  const invoiceDetails = receipt.invoice_details;

  // Safe property access with proper typing
  const customerName = detailedCustomer?.customer_name ?? (typeof receipt.customer === 'object' && receipt.customer !== null ? (receipt.customer as any).customer_name : extractName(receipt.customer as string));
  const customerPhone = detailedCustomer?.phone_number1 ?? (typeof receipt.customer === 'object' && receipt.customer !== null ? (receipt.customer as any).phone_number1 : 'N/A');
  const customerAddress = detailedCustomer?.address ?? (typeof receipt.customer === 'object' && receipt.customer !== null ? (receipt.customer as any).address : 'N/A');

  const branchAddress = detailedBranch?.address ?? (typeof receipt.branch === 'object' && receipt.branch !== null ? (receipt.branch as any).address : 'N/A');
  const branchPhone = detailedBranch?.phone_number ?? (typeof receipt.branch === 'object' && receipt.branch !== null ? (receipt.branch as any).phone_number : 'N/A');

  const issuedByName = typeof receipt.issued_by === 'string' ? extractName(receipt.issued_by) : (receipt.issued_by as any)?.full_name || 'N/A';

  const headerAddress = branchAddress !== 'N/A' ? branchAddress : logoData?.companyAddress || 'N/A';
  const headerPhone = branchPhone !== 'N/A' ? branchPhone : logoData?.companyPhone || 'N/A';

  const originalAmount = invoiceDetails?.adjusted_total_amount || '0.00';
  const refundAmount = receipt.amount || '0.00';
  const amountInWords = numberToWords(parseFloat(refundAmount));

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <CompanyLogo logoData={logoData} />
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{logoData?.companyName || 'N/A'}</Text>
            <View style={styles.companyDetailRow}>
              <MapPinMinusIcon style={styles.iconStyle} />
              <Text style={styles.companyDetails}>
                {headerAddress || 'N/A'}
              </Text>
            </View>
            <View style={styles.companyDetailRow}>
              <PhoneIcon style={styles.iconStyle} />
              <Text style={styles.companyDetails}>
                {headerPhone || 'N/A'}
              </Text>
            </View>
          </View>
        </View>

        {/* Title */}
        <View style={styles.titleSection}>
          <Text style={styles.titleText}>REFUND RECEIPT</Text>
          <Text style={styles.subtitleText}>Refund Transaction Confirmation</Text>
        </View>

        {/* Details Grid */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailsColumn}>
            <Text style={styles.sectionTitle}>Client Information</Text>
            <DetailRow label="Client Name" value={customerName} />
            <DetailRow label="Phone Number" value={customerPhone} />
            <DetailRow label="Address" value={customerAddress} />
          </View>
          <View style={styles.detailsColumn}>
            <Text style={styles.sectionTitle}>Refund Details</Text>
            <DetailRow label="Refund No" value={receipt.receipt_number} />
            <DetailRow label="Refund Date" value={receipt.issued_at} />
            <DetailRow label="Processed By" value={issuedByName} />
          </View>
        </View>

        {/* Invoice Summary */}
        {invoiceDetails && (
          <View>
            <Text style={styles.sectionTitle}>Original Invoice Summary</Text>
            <InvoiceSummaryTable invoiceDetails={invoiceDetails} />
          </View>
        )}

        {/* Refund Summary Section */}
        <View style={styles.summarySection}>
          <RefundMethodCard 
            amountInWords={amountInWords}
            refundType={receipt.payment_type_name}
            refundMethod={receipt.refund_method}
            issuedAt={receipt.issued_at}
          />
          <FinancialSummaryCardForRefund
            originalAmount={originalAmount}
            refundAmount={refundAmount}
            refundMethod={receipt.refund_method}
          />
        </View>

        {/* Notes */}
        {noteLines.length > 0 && noteLines[0].trim() !== "" && (
          <View style={styles.notesSection}>
            <Text style={styles.sectionTitle}>Refund Notes</Text>
            {noteLines.map((line, index) => (
              <Text key={index} style={styles.notesText}>• {line}</Text>
            ))}
          </View>
        )}

        {/* Signatures */}
        <View style={styles.signatureSection}>
            <View style={styles.signatureBlock}>
                <Text style={styles.signatureText}>Authorized Signature</Text>
            </View>
            <View style={styles.signatureBlock}>
                <Text style={styles.signatureText}>Client's Signature</Text>
            </View>
        </View>

        {/* Footer */}
        <View style={styles.fixedFooter} fixed>
          <Text style={styles.pageNumber}>
          </Text>
          <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => 
            `Page ${pageNumber} of ${totalPages}`
          } />
        </View>
      </Page>
    </Document>
  );
};