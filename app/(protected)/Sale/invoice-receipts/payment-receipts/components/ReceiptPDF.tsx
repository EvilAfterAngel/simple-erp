"use client";

import { Document, Page, Text, View, StyleSheet, Svg, Path, Circle } from '@react-pdf/renderer';
import { formatCurrency } from '@/lib/utils/utils';
import type { HydratedReceipt } from '../actions/paymentreceiptsactions';
import type { CompanyLogoData as TLogoData } from '@/app/(protected)/PrintData/actions'; // Using the same type
import { CompanyLogo } from '@/app/(protected)/PrintData/componentsforprint/CompanyLogo';
import { numberToWords } from '@/lib/utils/formatters';
import WatermarkSVG from '@/app/(protected)/PrintData/components/WatermarkSVG';

// --- ICON COMPONENTS (Copied from InvoicePDF for consistency) ---
const PhoneIcon = ({ style }: { style?: any }) => (
  <Svg style={style} viewBox="0 0 24 24">
    <Path fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />
  </Svg>
);
const MapPinIcon = ({ style }: { style?: any }) => (
  <Svg style={style} viewBox="0 0 24 24">
    <Path fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" d="M18.977 14C19.6 12.701 20 11.343 20 10a8 8 0 0 0-16 0c0 4.993 5.539 10.193 7.399 11.799a1 1 0 0 0 1.202 0 32 32 0 0 0 .824-.738" />
    <Circle fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" cx="12" cy="10" r="3" />
  </Svg>
);
const BuildingIcon = ({ style }: { style?: any }) => (
  <Svg style={style} viewBox="0 0 64 64">
    <Path d="M34.82,52.73H14.69V22.18a1,1,0,0,1,.52-.87L33.34,11.4a1,1,0,0,1,1.48.88Z" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M48.87,52.73H34.92V21.59L48.4,29.3a1,1,0,0,1,.47.85Z" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M9.46,52.73H54.54" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

// --- WATERMARK COMPONENT (Copied from InvoicePDF) ---
const Watermark = () => (
  <View fixed style={styles.watermarkContainer}>
    <WatermarkSVG />
  </View>
);

// --- STYLES (Copied directly from InvoicePDF.tsx) ---
const BORDER_COLOR = '#e0e0e0';
const ACCENT_COLOR_LIGHT = '#f0f0f0';
const SECONDARY_TEXT_COLOR = '#555';
const WARNING_COLOR = '#dc2626';

const styles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 150, // This padding is important to reserve space for the footer and signature
    paddingHorizontal: 30,
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: '#000',
  },
  headerBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    borderBottom: `2pt solid #000`,
    paddingBottom: 15,
  },
  logoContainer: {
    width: '40%',
  },
  companyInfoContainer: {
    width: '60%',
    alignItems: 'flex-end',
  },
  companyName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  companyDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  companyDetails: {
    fontSize: 9,
  },
  iconStyle: {
    width: 9,
    height: 9,
    marginRight: 5,
  },
  titleBlock: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 5,
  },
  infoBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 5,
    padding: 12,
    backgroundColor: 'transparent',
  },
  infoColumn: {
    width: '48%',
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 6,
    alignItems: 'flex-start',
  },
  infoLabel: {
    width: 80,
    fontWeight: 'bold',
    fontSize: 9,
  },
  infoValue: {
    flex: 1,
    fontSize: 9,
  },
  tableBlock: {
    width: '100%',
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#cacacaff',
    borderBottomWidth: 1,
    borderColor: '#000',
    alignItems: 'center',
    height: 25,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: BORDER_COLOR,
    minHeight: 25,
    alignItems: 'center',
  },
  tableCell: {
    paddingVertical: 5,
    paddingHorizontal: 5,
    fontSize: 8.5,
  },
  // Adjusted column widths for Receipt's table
  colSl: { width: '8%', textAlign: 'center' },
  colInvoiceNo: { width: '32%' },
  colInvoiceDate: { width: '25%' },
  colInvoiceTotal: { width: '15%', textAlign: 'right' },
  colAmountPaid: { width: '20%', textAlign: 'right' },
  tableHeaderCell: {
    fontWeight: 'bold',
    color: '#030303ff',
    fontSize: 9,
  },
  summarySection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    marginBottom: 15,
  },
  paymentMethodCard: {
    width: '58%',
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 5,
  },
  financialSummaryCard: {
    width: '40%',
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 5,
  },
  cardHeader: {
    backgroundColor: 'transparent',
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
    color: SECONDARY_TEXT_COLOR,
    width: '60%'
  },
  cardValue: {
    color: '#000',
    width: '40%',
    fontWeight: 'bold',
    textAlign: 'right'
  },
  inWordsBox: {
    borderBottomWidth: 1,
    borderColor: BORDER_COLOR,
    padding: 8,
  },
  inWordsText: {
    fontSize: 9,
    color: SECONDARY_TEXT_COLOR,
  },
  notesSection: {
    marginTop: 0,
    marginBottom: 15,
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 5,
    padding: 12,
    backgroundColor: 'transparent',
  },
  notesLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  notesContent: {
    fontSize: 9,
    color: SECONDARY_TEXT_COLOR,
    wordBreak: 'break-all',
  },
  signatureSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 15,
    borderTop: `1pt solid ${BORDER_COLOR}`,
    marginBottom: 20,
  },
  signatureBlock: {
    width: '45%',
  },
  signatureLine: {
    width: '100%',
    height: 1,
    backgroundColor: '#000',
    marginTop: 30,
    marginBottom: 8,
  },
  signatureText: {
    fontSize: 9,
    textAlign: 'center',
    color: '#555',
    textTransform: 'uppercase'
  },
  footerContainer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: `1pt solid ${BORDER_COLOR}`,
    paddingTop: 10,
  },
  pageNumber: {
    fontSize: 8,
    color: '#555'
  },
  watermarkContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: -1,
    opacity: 0.1,
  },
});

// --- REUSABLE COMPONENTS (Adapted for Receipt Data) ---

const PaymentMethodCard: React.FC<{
  amountInWords: string;
  paymentType: string;
  paymentAccount: string;
  paymentDate: string;
}> = ({ amountInWords, paymentType, paymentAccount, paymentDate }) => (
  <View style={styles.paymentMethodCard}>
    <View style={styles.cardHeader}><Text>Payment Details</Text></View>
    <View style={styles.inWordsBox}>
      <Text style={styles.inWordsText}>Amount Paid In Words: {amountInWords}</Text>
    </View>
    <View style={styles.cardRow}>
      <Text style={styles.cardLabel}>Payment Type:</Text>
      <Text style={styles.cardValue}>{paymentType}</Text>
    </View>
    <View style={styles.cardRow}>
      <Text style={styles.cardLabel}>Paid To Account:</Text>
      <Text style={styles.cardValue}>{paymentAccount}</Text>
    </View>
    <View style={[styles.cardRow, styles.cardRowLast]}>
      <Text style={styles.cardLabel}>Payment Date:</Text>
      <Text style={styles.cardValue}>{paymentDate}</Text>
    </View>
  </View>
);

const FinancialSummaryCard: React.FC<{
  invoiceTotal: number;
  amountPaid: number;
  remainingDue: number;
}> = ({ invoiceTotal, amountPaid, remainingDue }) => {
  const isPositiveDue = remainingDue > 0;
  return (
    <View style={styles.financialSummaryCard}>
      <View style={styles.cardHeader}><Text>Invoice Financial Summary</Text></View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Original Invoice Total:</Text>
        <Text style={styles.cardValue}>{formatCurrency(invoiceTotal)}</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Amount Paid (This Receipt):</Text>
        <Text style={styles.cardValue}>{formatCurrency(amountPaid)}</Text>
      </View>
      <View style={[styles.cardRow, styles.cardRowLast]}>
        <Text style={[styles.cardLabel, { fontWeight: 'bold', color: '#000' }]}>
          Remaining Due on Invoice:
        </Text>
        <Text style={[styles.cardValue, { fontWeight: 'bold' }, isPositiveDue ? { color: WARNING_COLOR } : { color: '#000' }]}>
          {formatCurrency(remainingDue)}
        </Text>
      </View>
    </View>
  );
};

const InvoiceDetailsTable: React.FC<{ receipt: HydratedReceipt }> = ({ receipt }) => {
  const invoice = receipt.invoice_details;
  if (!invoice) return null;

  return (
    <View style={styles.tableBlock}>
      <View style={styles.tableHeader} fixed>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colSl]}>SL#</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colInvoiceNo]}>Invoice Number</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colInvoiceDate]}>Invoice Date</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colInvoiceTotal]}>Invoice Total</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colAmountPaid]}>Amount Paid</Text>
      </View>
      <View style={styles.tableRow} wrap={false}>
        <Text style={[styles.tableCell, styles.colSl]}>1</Text>
        <Text style={[styles.tableCell, styles.colInvoiceNo]}>{invoice.invoice_number}</Text>
        <Text style={[styles.tableCell, styles.colInvoiceDate]}>{invoice.invoice_date}</Text>
        <Text style={[styles.tableCell, styles.colInvoiceTotal]}>{formatCurrency(parseFloat(invoice.adjusted_total_amount))}</Text>
        <Text style={[styles.tableCell, styles.colAmountPaid]}>{formatCurrency(parseFloat(receipt.amount))}</Text>
      </View>
    </View>
  );
};

const HeaderBlock: React.FC<{ logoData: TLogoData | null; branchName: string; branchAddress: string; branchPhone: string; }> = ({ logoData, branchName, branchAddress, branchPhone }) => (
  <View style={styles.headerBlock}>
    <View style={styles.logoContainer}><CompanyLogo logoUrl={logoData?.logoUrl || undefined} /></View>
    <View style={styles.companyInfoContainer}>
      <Text style={styles.companyName}>{logoData?.companyName || 'Company Name'}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <BuildingIcon style={{ width: 12, height: 12, marginRight: 6, color: '#000000' }} />
        <Text style={[styles.companyDetails, { fontWeight: 'bold' }]}>{branchName}</Text>
      </View>
      <View style={styles.companyDetailRow}><MapPinIcon style={styles.iconStyle} /><Text style={styles.companyDetails}>{branchAddress || 'N/A'}</Text></View>
      <View style={styles.companyDetailRow}><PhoneIcon style={styles.iconStyle} /><Text style={styles.companyDetails}>{branchPhone || 'N/A'}</Text></View>
    </View>
  </View>
);

const ReceiptInfoBlock: React.FC<{ customerName: string; customerPhone: string; customerAddress: string; receiptNumber: string; receiptDate: string; issuedByName: string; branchName: string; }> = ({ customerName, customerPhone, customerAddress, receiptNumber, receiptDate, issuedByName, branchName }) => (
  <View style={styles.infoBlock}>
    <View style={styles.infoColumn}>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Client Name</Text><Text style={styles.infoValue}>: {customerName}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Phone No</Text><Text style={styles.infoValue}>: {customerPhone}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Address</Text><Text style={styles.infoValue}>: {customerAddress}</Text></View>
    </View>
    <View style={styles.infoColumn}>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Receipt No</Text><Text style={styles.infoValue}>: {receiptNumber}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Date</Text><Text style={styles.infoValue}>: {receiptDate}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Received By</Text><Text style={styles.infoValue}>: {issuedByName}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Branch</Text><Text style={styles.infoValue}>: {branchName}</Text></View>
    </View>
  </View>
);

const NotesSection: React.FC<{ notes: string; }> = ({ notes }) => (
  notes ? (<View style={styles.notesSection} wrap={false}><Text style={styles.notesLabel}>Internal Notes:</Text><Text style={styles.notesContent}>{notes}</Text></View>) : null
);

const SignatureSection: React.FC = () => (
  <View style={styles.signatureSection} wrap={false}>
    <View style={styles.signatureBlock}><View style={styles.signatureLine} /><Text style={styles.signatureText}>Authorized Signature</Text></View>
    <View style={styles.signatureBlock}><View style={styles.signatureLine} /><Text style={styles.signatureText}>Customer Signature</Text></View>
  </View>
);


// --- MAIN RECEIPT PDF COMPONENT ---
interface ReceiptPDFProps {
  receipt: HydratedReceipt;
  logoData: TLogoData | null;
}

const formatAccountDetails = (accountDetails: any): string => {
    if (!accountDetails) return 'N/A';
    const { type, details } = accountDetails;
    return details?.account_name || details?.bank_details?.name || 'N/A';
};

export const ReceiptPDF = ({ receipt, logoData }: ReceiptPDFProps) => {
  const invoice = receipt.invoice_details;

  // Data Extraction with fallbacks
  const customerName = invoice?.customer?.customer_name ?? 'N/A';
  const customerPhone = invoice?.customer?.phone_number1 ?? 'N/A';
  const customerAddress = invoice?.customer?.address ?? 'N/A';
  const issuedByName = (typeof receipt.issued_by === 'object' ? receipt.issued_by?.full_name : receipt.issued_by) || 'N/A';
  const branchName = invoice?.branch?.name || 'Main Branch';
  const branchAddress = invoice?.branch?.address || 'Default Address';
  const branchPhone = invoice?.branch?.phone_number || 'Default Phone';

  // Financial calculations
  const amountPaid = parseFloat(receipt.amount || '0');
  const invoiceTotal = parseFloat(invoice?.adjusted_total_amount || '0');
  // Calculate remaining due based on invoice due *before* this payment
  const invoiceDueBeforeThisPayment = parseFloat(invoice?.due_amount || '0');
  const remainingDue = invoiceDueBeforeThisPayment - amountPaid;
  
  const amountInWords = numberToWords(amountPaid);
  const paymentAccount = formatAccountDetails(receipt.account_details);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Watermark />
        <HeaderBlock logoData={logoData} branchName={branchName} branchAddress={branchAddress} branchPhone={branchPhone} />
        <View style={styles.titleBlock}><Text style={styles.title}>PAYMENT RECEIPT</Text></View>
        <ReceiptInfoBlock
          customerName={customerName}
          customerPhone={customerPhone}
          customerAddress={customerAddress}
          receiptNumber={receipt.receipt_number}
          receiptDate={receipt.issued_at}
          issuedByName={issuedByName}
          branchName={branchName}
        />
        <InvoiceDetailsTable receipt={receipt} />
        <View style={styles.summarySection} wrap={false}>
          <PaymentMethodCard
            amountInWords={amountInWords}
            paymentType={receipt.payment_type_name}
            paymentAccount={paymentAccount}
            paymentDate={receipt.issued_at}
          />
          <FinancialSummaryCard
            invoiceTotal={invoiceTotal}
            amountPaid={amountPaid}
            remainingDue={remainingDue}
          />
        </View>
        <NotesSection notes={receipt.notes || ''} />

        <SignatureSection />

        <View style={styles.footerContainer} fixed>
          <View style={styles.footer}>
            <Text style={styles.pageNumber}>Generated on: {new Date().toLocaleDateString()}</Text>
            <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
          </View>
        </View>
      </Page>
    </Document>
  );
};