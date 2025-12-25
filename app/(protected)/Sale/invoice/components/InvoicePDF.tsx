"use client";

import { Document, Page, Text, View, StyleSheet, Svg, Path, Circle } from '@react-pdf/renderer';
import { formatCurrency } from '@/lib/utils/utils';
import type { HydratedInvoice } from '../actions/invoiceactions';
import type { CompanyLogoData as TLogoData } from '@/app/(protected)/PrintData/actions';
import { CompanyLogo } from '@/app/(protected)/PrintData/componentsforprint/CompanyLogo';
import { numberToWords } from '@/lib/utils/formatters';
import WatermarkSVG from '@/app/(protected)/PrintData/components/WatermarkSVG';

// --- ICON COMPONENTS ---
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
    <Path d="M28.1,24.86H21.06" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M43.66,32.41H40.14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M43.66,36.9H40.14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M43.66,41.71H40.14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M43.66,46.19H40.14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M28.1,30.44H21.06" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M28.1,35.94H21.06" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M28.1,41.44H21.06" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M28.1,46.94H21.06" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <Path d="M9.46,52.73H54.54" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

// --- WATERMARK COMPONENT ---
const Watermark = () => (
  <View fixed style={styles.watermarkContainer}>
    <WatermarkSVG />
  </View>
);

// --- STYLES ---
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
  colSl: { width: '8%', textAlign: 'center' },
  colSku: { width: '15%' },
  colDetails: { width: '37%' },
  colPrice: { width: '12%', textAlign: 'right' },
  colQty: { width: '10%', textAlign: 'center' },
  colTotal: { width: '18%', textAlign: 'right' },
  tableHeaderCell: {
    fontWeight: 'bold',
    color: '#030303ff',
    fontSize: 9,
  },
  tableTotalRow: {
    flexDirection: 'row',
    borderTopWidth: 1.5,
    borderColor: '#000',
    alignItems: 'center',
    height: 28,
  },
  tableTotalLabelCell: {
    padding: 6,
    fontSize: 9,
    fontWeight: 'bold',
    textAlign: 'right',
    width: '82%',
  },
  tableTotalValueCell: {
    padding: 6,
    fontSize: 9,
    fontWeight: 'bold',
    textAlign: 'right',
    width: '18%',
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
  zIndex: -1, // This is correct - keeps it behind content
  opacity: 0.1, // Adjust this as needed
},
});


// --- REUSABLE COMPONENTS (Unchanged) ---
const PaymentMethodCard: React.FC<{
  amountInWords: string;
  paymentDetails: any[];
  paymentMethod: string;
  deliveryDate: string;
}> = ({ amountInWords, paymentDetails, paymentMethod, deliveryDate }) => (
  <View style={styles.paymentMethodCard}>
    <View style={styles.cardHeader}><Text>Payment Method</Text></View>
    <View style={styles.inWordsBox}>
      <Text style={styles.inWordsText}>In Words: {amountInWords}</Text>
    </View>
    {paymentDetails && paymentDetails.length > 0 ? (
      paymentDetails.map((payment, index) => (
        <View key={index} style={styles.cardRow}>
          <Text style={styles.cardLabel}>Paid via {payment.payment_type_name}:</Text>
          <Text style={styles.cardValue}>{formatCurrency(parseFloat(payment.amount))}</Text>
        </View>
      ))
    ) : (
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>No payments made</Text>
        <Text style={styles.cardValue}>{formatCurrency(0)}</Text>
      </View>
    )}
    <View style={styles.cardRow}>
      <Text style={styles.cardLabel}>Payment Status:</Text>
      <Text style={styles.cardValue}>{paymentMethod}</Text>
    </View>
    <View style={[styles.cardRow, styles.cardRowLast]}>
      <Text style={styles.cardLabel}>Delivery Date:</Text>
      <Text style={styles.cardValue}>{deliveryDate}</Text>
    </View>
  </View>
);
const FinancialSummaryCard: React.FC<{
  grandTotal: number;
  previousDues: number;
  todayDue: number;
  customerTotalDue: number;
}> = ({ grandTotal, previousDues, todayDue, customerTotalDue }) => {
  const isPositiveDue = customerTotalDue > 0;
  return (
    <View style={styles.financialSummaryCard}>
      <View style={styles.cardHeader}><Text>Financial Summary</Text></View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Grand Total:</Text>
        <Text style={styles.cardValue}>{formatCurrency(grandTotal)}</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Previous Balance:</Text>
        <Text style={styles.cardValue}>{formatCurrency(previousDues)}</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>This Invoice's Due:</Text>
        <Text style={styles.cardValue}>{formatCurrency(todayDue)}</Text>
      </View>
      <View style={[styles.cardRow, styles.cardRowLast]}>
        <Text style={[styles.cardLabel, { fontWeight: 'bold', color: '#000' }]}>
          Total Due Now:
        </Text>
        <Text style={[styles.cardValue, { fontWeight: 'bold' }, isPositiveDue ? { color: WARNING_COLOR } : { color: '#000' }]}>
          {formatCurrency(customerTotalDue)}
        </Text>
      </View>
    </View>
  );
};
const ItemsTable: React.FC<{ items: any[]; total: number; }> = ({ items, total }) => {
  return (
    <View style={styles.tableBlock}>
      <View style={styles.tableHeader} fixed>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colSl]}>SL#</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colSku]}>SKU</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colDetails]}>Item Details</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colPrice]}>Unit Price</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colQty]}>Quantity</Text>
        <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colTotal]}>Total Price</Text>
      </View>
      {items.map((item, index) => (
        <View key={item.id} style={styles.tableRow} wrap={false}>
          <Text style={[styles.tableCell, styles.colSl]}>{index + 1}</Text>
          <Text style={[styles.tableCell, styles.colSku]}>{item.product?.product_sku || 'N/A'}</Text>
          <Text style={[styles.tableCell, styles.colDetails]}>{item.product?.product_name || 'N/A'}</Text>
          <Text style={[styles.tableCell, styles.colPrice]}>{formatCurrency(parseFloat(item.unit_cost))}</Text>
          <Text style={[styles.tableCell, styles.colQty]}>{item.quantity}</Text>
          <Text style={[styles.tableCell, styles.colTotal]}>{formatCurrency(parseFloat(item.total_price))}</Text>
        </View>
      ))}
      <View style={styles.tableTotalRow} wrap={false}>
        <Text style={styles.tableTotalLabelCell}>Total</Text>
        <Text style={styles.tableTotalValueCell}>{formatCurrency(total)}</Text>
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
const ClientInfoBlock: React.FC<{ customerName: string; customerPhone: string; customerAddress: string; invoiceNumber: string; invoiceDate: string; issuedByName: string; branchName: string; }> = ({ customerName, customerPhone, customerAddress, invoiceNumber, invoiceDate, issuedByName, branchName }) => (
  <View style={styles.infoBlock}>
    <View style={styles.infoColumn}>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Client Name</Text><Text style={styles.infoValue}>: {customerName}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Phone No</Text><Text style={styles.infoValue}>: {customerPhone}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Address</Text><Text style={styles.infoValue}>: {customerAddress}</Text></View>
    </View>
    <View style={styles.infoColumn}>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Invoice no</Text><Text style={styles.infoValue}>: {invoiceNumber}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Date</Text><Text style={styles.infoValue}>: {invoiceDate}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Sold By</Text><Text style={styles.infoValue}>: {issuedByName}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Branch</Text><Text style={styles.infoValue}>: {branchName}</Text></View>
    </View>
  </View>
);
const NotesSection: React.FC<{ notes: string; }> = ({ notes }) => (
  notes ? (<View style={styles.notesSection} wrap={false}><Text style={styles.notesLabel}>Internal Notes:</Text><Text style={styles.notesContent}>{notes}</Text></View>) : null
);

// --- MODIFICATION 1: Added `wrap={false}` to prevent this component from splitting across pages ---
const SignatureSection: React.FC = () => (
  <View style={styles.signatureSection} wrap={false}>
    <View style={styles.signatureBlock}><View style={styles.signatureLine} /><Text style={styles.signatureText}>Prepared By</Text></View>
    <View style={styles.signatureBlock}><View style={styles.signatureLine} /><Text style={styles.signatureText}>Customer Signature</Text></View>
  </View>
);

// --- MAIN INVOICE PDF COMPONENT ---
interface InvoicePDFProps {
  invoice: HydratedInvoice;
  logoData: TLogoData | null;
}

export const InvoicePDF = ({ invoice, logoData }: InvoicePDFProps) => {
  const customerName = invoice.customer?.customer_name ?? 'N/A';
  const customerPhone = invoice.customer?.phone_number1 ?? 'N/A';
  const customerAddress = invoice.customer?.address ?? 'N/A';
  const issuedByName = invoice.created_by?.full_name || invoice.created_by?.email || 'N/A';
  const branchName = invoice.branch?.name || 'Main Branch';
  const branchAddress = invoice.branch?.address || 'Default Address';
  const branchPhone = invoice.branch?.phone_number || 'Default Phone';

  const total = invoice.items.reduce((sum, item) => sum + parseFloat(item.total_price), 0);
  const paidAmount = parseFloat(invoice.paid_amount);
  const grandTotal = parseFloat(invoice.adjusted_total_amount);
  const customerTotalDue = parseFloat(invoice.customer?.total_due || "0");
  const todayDue = parseFloat(invoice.due_amount);
  const previousDues = customerTotalDue - todayDue;
  const amountInWords = numberToWords(grandTotal);

  let paymentMethod: 'Full' | 'Partial' | 'Due' = 'Due';
  if (paidAmount >= grandTotal && grandTotal > 0) {
    paymentMethod = 'Full';
  } else if (paidAmount > 0) {
    paymentMethod = 'Partial';
  }

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Watermark />
        <HeaderBlock logoData={logoData} branchName={branchName} branchAddress={branchAddress} branchPhone={branchPhone} />
        <View style={styles.titleBlock}><Text style={styles.title}>INVOICE</Text></View>
        <ClientInfoBlock customerName={customerName} customerPhone={customerPhone} customerAddress={customerAddress} invoiceNumber={invoice.invoice_number} invoiceDate={invoice.invoice_date} issuedByName={issuedByName} branchName={branchName} />
        <ItemsTable items={invoice.items} total={total} />
        <View style={styles.summarySection} wrap={false}>
          <PaymentMethodCard amountInWords={amountInWords} paymentDetails={invoice.payment_details} paymentMethod={paymentMethod} deliveryDate={invoice.invoice_date} />
          <FinancialSummaryCard grandTotal={grandTotal} previousDues={previousDues} todayDue={todayDue} customerTotalDue={customerTotalDue} />
        </View>
        <NotesSection notes={invoice.notes || ''} />

        {/* --- MODIFICATION 2: Moved SignatureSection out of the fixed container --- */}
        {/* SignatureSection is now in the normal document flow, so it will only appear at the end of the content. */}
        <SignatureSection />

        {/* This container ONLY holds the footer content that should repeat on every page. */}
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