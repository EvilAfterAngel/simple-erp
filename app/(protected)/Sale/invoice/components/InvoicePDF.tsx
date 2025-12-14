"use client";

import { Document, Page, Text, View, StyleSheet, Svg, Path, Circle } from '@react-pdf/renderer';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import type { HydratedInvoice } from '../actions/invoiceactions';
import type { LogoData as TLogoData } from '@/app/(protected)/PrintData/types';
import { CompanyLogo } from '@/app/(protected)/PrintData/componentsforprint/CompanyLogo';
import { numberToWords } from '@/lib/utils/formatters';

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

const MapPinIcon = ({ style }: { style?: any }) => (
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
  </Svg>
);

// --- STYLES ---
const BORDER_COLOR = '#e0e0e0';
const ACCENT_COLOR_LIGHT = '#f0f0f0';
const SECONDARY_TEXT_COLOR = '#555';
const WARNING_COLOR = '#dc2626'; // Red for Payables/Dues

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#000',
  },

  // Header Section
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 25,
    paddingBottom: 10,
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
  },
  iconStyle: {
    width: 9,
    height: 9,
    marginRight: 4,
  },

  // Title Section
  titleContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  titleUnderline: {
    width: '100%',
    height: 1.5,
    backgroundColor: '#000',
    marginTop: 4,
  },

  // Info Section (Client & Invoice Details)
  infoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  infoColumn: {
    width: '48%',
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 3,
  },
  infoLabel: {
    width: 80,
    fontWeight: 'bold',
  },
  infoValue: {
    flex: 1,
  },

  // Table Section
  table: {
    width: '100%',
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderBottomWidth: 1,
    borderColor: '#ccc',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: '#eee',
  },
  tableCell: {
    padding: 6,
    fontSize: 9,
  },
  colSl: { width: '8%', textAlign: 'center' },
  colSku: { width: '15%' },
  colDetails: { width: '37%' },
  colPrice: { width: '12%' },
  colQty: { width: '10%', textAlign: 'center' },
  colTotal: { width: '18%' },
  tableHeaderCell: {
    fontWeight: 'bold',
  },
  tableTotalRow: {
    flexDirection: 'row',
    borderTopWidth: 1.5,
    borderColor: '#000',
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
    width: '18%',
  },

  // Summary Section (for side by side layout)
  summarySection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  // Payment Method Card
  paymentMethodCard: {
    width: '55%',
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 3
  },

  // Financial Summary Card
  financialSummaryCard: {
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

  // --- Signature & Footer ---
  signatureSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30, // 30 padding on top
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
    color: '#555',
    textTransform: 'uppercase'
  },
  fixedFooter: {
    position: 'absolute',
    bottom: 15,
    left: 30,
    right: 30,
    borderTop: `1pt solid #e0e0e0`,
    paddingTop: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  pageNumber: {
    fontSize: 8,
    color: '#555'
  }
});

// --- REUSABLE COMPONENTS ---
const PaymentMethodCard: React.FC<{
  amountInWords: string;
  paymentDetails: any[];
  paymentMethod: string;
  deliveryDate: string;
}> = ({ amountInWords, paymentDetails, paymentMethod, deliveryDate }) => (
  <View style={styles.paymentMethodCard}>
    <View style={styles.cardHeader}><Text>Payment Method</Text></View>

    {/* In Words Section */}
    <View style={styles.inWordsBox}>
      <Text style={styles.inWordsText}>In Words: {amountInWords}</Text>
    </View>

    {/* Payment Details */}
    {paymentDetails.map((payment, index) => (
      <View key={index} style={styles.cardRow}>
        <Text style={styles.cardLabel}>Paid via {payment.payment_type_name} on {payment.payment_date}:</Text>
        <Text style={styles.cardValue}>Tk {formatCurrency(parseFloat(payment.amount))}</Text>
      </View>
    ))}
    {/* Payment Method and Delivery Date */}
    <View style={[styles.cardRow, styles.cardRowLast]}>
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
  grandTotal: string;
  previousDues: string;
  todayDue: string;
  totalPayableReturnable: string;
}> = ({ grandTotal, previousDues, todayDue, totalPayableReturnable }) => {
  const totalPayableReturnableValue = parseFloat(totalPayableReturnable);
  const isPositiveDue = totalPayableReturnableValue > 0;

  return (
    <View style={styles.financialSummaryCard}>
      <View style={styles.cardHeader}><Text>Financial Summary</Text></View>

      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Grand Total:</Text>
        <Text style={styles.cardValue}>Tk {formatCurrency(grandTotal)}</Text>
      </View>

      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Previous Dues:</Text>
        <Text style={styles.cardValue}>Tk {formatCurrency(previousDues)}</Text>
      </View>

      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Today's Due:</Text>
        <Text style={styles.cardValue}>Tk {formatCurrency(todayDue)}</Text>
      </View>

      <View style={[styles.cardRow, styles.cardRowLast]}>
        <Text style={[styles.cardLabel, { fontWeight: 'bold', color: '#000' }]}>
          Total Payable/Returnable:
        </Text>

        <Text style={[
          styles.cardValue,
          { fontWeight: 'bold' },
          isPositiveDue ? { color: WARNING_COLOR } : { color: '#000' }
        ]}>
          Tk {formatCurrency(totalPayableReturnable)}
        </Text>
      </View>
    </View>
  );
};

// Main Content Component for first page(s)
const InvoiceContent: React.FC<{
  invoice: HydratedInvoice;
  logoData: TLogoData | null;
  headerAddress: string;
  headerPhone: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  issuedByName: string;
  total: number;
  grandTotal: string;
  previousDues: string;
  todayDue: string;
  paymentMethod: 'Full' | 'Partial' | 'Due';
  amountInWords: string;
  totalPayableReturnable: string;
}> = ({
  invoice,
  logoData,
  headerAddress,
  headerPhone,
  customerName,
  customerPhone,
  customerAddress,
  issuedByName,
  total,
  grandTotal,
  previousDues,
  todayDue,
  paymentMethod,
  amountInWords,
  totalPayableReturnable
}) => {
    return (
      // Use wrap={false} to prevent this content block from splitting across pages
      <View wrap={false}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <CompanyLogo logoData={logoData} />
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{logoData?.companyName || 'Company Name N/A'}</Text>
            <View style={styles.companyDetailRow}>
              <MapPinIcon style={styles.iconStyle} />
              <Text style={styles.companyDetails}>
                {headerAddress || 'Test Showroom Address'}
              </Text>
            </View>
            <View style={styles.companyDetailRow}>
              <PhoneIcon style={styles.iconStyle} />
              <Text style={styles.companyDetails}>
                {headerPhone || '01648686424'}
              </Text>
            </View>
          </View>
        </View>

        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>INVOICE</Text>
          <View style={styles.titleUnderline} />
        </View>

        {/* Client & Invoice Info */}
        <View style={styles.infoContainer}>
          <View style={styles.infoColumn}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Client Name</Text>
              <Text style={styles.infoValue}>: {customerName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phone No</Text>
              <Text style={styles.infoValue}>: {customerPhone}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Address</Text>
              <Text style={styles.infoValue}>: {customerAddress}</Text>
            </View>
          </View>
          <View style={styles.infoColumn}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Invoice no</Text>
              <Text style={styles.infoValue}>: {invoice.invoice_number}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Date</Text>
              <Text style={styles.infoValue}>: {invoice.invoice_date}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Sold By</Text>
              <Text style={styles.infoValue}>: {issuedByName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Branch</Text>
              <Text style={styles.infoValue}>: {invoice.branch?.name || 'N/A'}</Text>
            </View>
          </View>
        </View>

        {/* Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colSl]}>SL#</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colSku]}>SKU</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colDetails]}>Item Details</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colPrice]}>Unit Price</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colQty]}>Quantity</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colTotal]}>Total Price</Text>
          </View>
          {/* Table rows can wrap to the next page if needed */}
          {invoice.items.map((item, index) => (
            <View key={item.id} style={styles.tableRow} wrap={false}>
              <Text style={[styles.tableCell, styles.colSl]}>{index + 1}</Text>
              <Text style={[styles.tableCell, styles.colSku]}>{item.product?.product_sku || 'N/A'}</Text>
              <Text style={[styles.tableCell, styles.colDetails]}>{item.product?.product_name || 'N/A'}</Text>
              <Text style={[styles.tableCell, styles.colPrice]}>Tk {item.unit_cost}</Text>
              <Text style={[styles.tableCell, styles.colQty]}>{item.quantity}</Text>
              <Text style={[styles.tableCell, styles.colTotal]}>Tk {item.total_price}</Text>
            </View>
          ))}
          <View style={styles.tableTotalRow}>
            <Text style={styles.tableTotalLabelCell}>Total</Text>
            <Text style={styles.tableTotalValueCell}>Tk {formatCurrency(total)}</Text>
          </View>
        </View>

        {/* Summary Section - Side by Side */}
        <View style={styles.summarySection}>
          <PaymentMethodCard
            amountInWords={amountInWords}
            paymentDetails={invoice.payment_details}
            paymentMethod={paymentMethod}
            deliveryDate={invoice.invoice_date}
          />
          <FinancialSummaryCard
            grandTotal={grandTotal}
            previousDues={previousDues}
            todayDue={todayDue}
            totalPayableReturnable={totalPayableReturnable}
          />
        </View>

        {invoice.notes && (
          <View style={[styles.inWordsBox, { marginTop: 15 }]}>
            <Text style={{ fontSize: 10, fontWeight: 'bold', marginBottom: 5 }}>Internal Notes:</Text>
            <Text style={{ fontSize: 9 }}>{invoice.notes}</Text>
          </View>
        )}
      </View>
    );
  };

// Signature/Footer Component
const LastPageContent: React.FC = () => {
  return (
    // This container will grow to fill the remaining space on the page
    <View style={{ flexGrow: 1, justifyContent: 'flex-end' }}>
      {/* Signatures positioned at the bottom */}
      <View style={styles.signatureSection}>
        <View style={styles.signatureBlock}>
          <Text style={styles.signatureText}>Prepared By</Text>
        </View>
        <View style={styles.signatureBlock}>
          <Text style={styles.signatureText}>Customer Signature</Text>
        </View>
      </View>
    </View>
  );
};

// --- MAIN INVOICE PDF COMPONENT (CORRECTED) ---
interface InvoicePDFProps {
  invoice: HydratedInvoice;
  logoData: TLogoData | null;
}

export const InvoicePDF = ({ invoice, logoData }: InvoicePDFProps) => {
  const customerName = invoice.customer?.customer_name ?? 'N/A';
  const customerPhone = invoice.customer?.phone_number1 ?? 'N/A';
  const customerAddress = invoice.customer?.address ?? 'N/A';

  const issuedByName = invoice.created_by?.full_name || invoice.created_by?.email || 'N/A';

  const headerAddress = invoice.branch?.address || logoData?.companyAddress || 'Default Address';
  const headerPhone = invoice.branch?.phone_number || logoData?.companyPhone || 'Default Phone';

  // Calculate totals for the PDF
  const total = invoice.items.reduce((sum, item) => sum + parseFloat(item.total_price), 0);
  const paidAmount = parseFloat(invoice.paid_amount);
  const grandTotal = parseFloat(invoice.adjusted_total_amount);
  const todayDue = parseFloat(invoice.due_amount);

  // Derive previous dues: total customer due - current invoice due
  const previousDues = parseFloat(invoice.customer.total_due) - todayDue;

  // Determine payment method status
  let paymentMethod: 'Full' | 'Partial' | 'Due' = 'Due';
  if (paidAmount >= grandTotal) {
    paymentMethod = 'Full';
  } else if (paidAmount > 0) {
    paymentMethod = 'Partial';
  }

  // Amount in words for the paid amount
  const amountInWords = numberToWords(paidAmount);

  // Total Payable/Returnable
  const totalPayableReturnable = todayDue;

  return (
    <Document>
      {/* 
        A single Page component wraps all content.
        React-PDF will automatically create new pages if the content overflows.
      */}
      <Page size="A4" style={styles.page}>
        {/* Render the main invoice content */}
        <InvoiceContent
          invoice={invoice}
          logoData={logoData}
          headerAddress={headerAddress}
          headerPhone={headerPhone}
          customerName={customerName}
          customerPhone={customerPhone}
          customerAddress={customerAddress}
          issuedByName={issuedByName}
          total={total}
          grandTotal={grandTotal.toString()}
          previousDues={previousDues.toString()}
          todayDue={todayDue.toString()}
          paymentMethod={paymentMethod}
          amountInWords={amountInWords}
          totalPayableReturnable={totalPayableReturnable.toString()}
        />

        {/* 
          Render the signature block right after the main content.
          Its flexbox styling will push it to the bottom of the available space.
        */}
        <LastPageContent />
        
        {/* 
          The fixed footer will appear on every page that gets rendered.
        */}
        <View style={styles.fixedFooter} fixed>
          <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};