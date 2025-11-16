import { Document, Page, Text, View, StyleSheet, Svg, Path, Circle } from '@react-pdf/renderer';
import { HydratedChallanForPrint } from '../types/challanTypes';
import { formatDate } from '@/lib/utils/utils';
import { CompanyLogo } from '@/app/(protected)/PrintData/componentsforprint/CompanyLogo';
import type { LogoData } from '@/app/(protected)/PrintData/types';

// --- STYLES ---
const BORDER_COLOR = '#e0e0e0';
const ACCENT_COLOR_LIGHT = '#f0f0f0';
const SECONDARY_TEXT_COLOR = '#555';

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
    color: '#000',
    marginBottom: 4
  },
  subtitleText: {
    fontSize: 10,
    color: SECONDARY_TEXT_COLOR,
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

  // Column widths for items table
  colSl: { width: '8%', textAlign: 'center' },
  colProduct: { width: '62%' },
  colQty: { width: '15%', textAlign: 'right' },
  colSku: { width: '15%', textAlign: 'left' },

  // Summary Section
  summarySection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
  },
  
  // Delivery Info Card
  deliveryInfoCard: {
    width: '60%',
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 3
  },
  
  // Status Card
  statusCard: {
    width: '35%',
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
    color: SECONDARY_TEXT_COLOR,
    width: '50%'
  },
  cardValue: {
    color: '#000',
    width: '50%',
    fontWeight: 'bold'
  },

  // Notes Section
  notesSection: {
    marginTop: 15,
    padding: 8,
    borderRadius: 4,
    border: `1pt solid ${BORDER_COLOR}`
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
  },

  // Status Badge
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    fontSize: 8,
    fontWeight: 'bold',
    textTransform: 'capitalize'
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

// --- REUSABLE COMPONENTS ---
const DetailRow = ({ label, value }: { label: string; value: string | null }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}:</Text>
    <Text style={styles.detailValue}>{value || 'N/A'}</Text>
  </View>
);

// --- Items Table Component ---
const ItemsTable: React.FC<{ items: HydratedChallanForPrint['items'] }> = ({ items }) => {
  return (
    <View style={styles.tableContainer}>
      <View style={[styles.tableRow, styles.tableHeader]}>
        <Text style={[styles.tableCell, styles.colSl]}>SL#</Text>
        <Text style={[styles.tableCell, styles.colSku]}>SKU</Text>
        <Text style={[styles.tableCell, styles.colProduct]}>Product Description</Text>
        <Text style={[styles.tableCell, styles.colQty, styles.tableCellLast]}>Quantity</Text>
      </View>
      {items.map((item, index) => (
        <View 
          key={item.id} 
          style={[
            styles.tableRow,
            index === items.length - 1 ? { borderBottomWidth: 0 } : {}
          ]}
        >
          <Text style={[styles.tableCell, styles.colSl]}>{index + 1}</Text>
          <Text style={[styles.tableCell, styles.colSku]}>{item.product_sku}</Text>
          <Text style={[styles.tableCell, styles.colProduct]}>{item.product_name}</Text>
          <Text style={[styles.tableCell, styles.colQty, styles.tableCellLast]}>{item.quantity}</Text>
        </View>
      ))}
    </View>
  );
};

// --- Delivery Info Card ---
const DeliveryInfoCard: React.FC<{
  deliveryDate: string | null;
  deliveryAddress: string | null;
  notes: string | null;
}> = ({ deliveryDate, deliveryAddress, notes }) => (
  <View style={styles.deliveryInfoCard}>
    <View style={styles.cardHeader}><Text>Delivery Information</Text></View>
    <View style={styles.cardRow}>
      <Text style={styles.cardLabel}>Delivery Date:</Text>
      <Text style={styles.cardValue}>
        {deliveryDate && deliveryDate !== 'N/A' ? formatDate(deliveryDate) : 'Not scheduled'}
      </Text>
    </View>
    <View style={styles.cardRow}>
      <Text style={styles.cardLabel}>Delivery Address:</Text>
      <Text style={styles.cardValue}>{deliveryAddress || 'Same as customer address'}</Text>
    </View>
    <View style={[styles.cardRow, styles.cardRowLast]}>
      <Text style={styles.cardLabel}>Special Instructions:</Text>
      <Text style={styles.cardValue}>{notes || 'None'}</Text>
    </View>
  </View>
);

// --- Status Card ---
const StatusCard: React.FC<{
  status: string;
  challanNumber: string;
  invoiceNumber: string;
  createdAt: string;
}> = ({ status, challanNumber, invoiceNumber, createdAt }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'delivered': return '#10b981';
      case 'in_progress': return '#3b82f6';
      case 'booking': return '#f59e0b';
      case 'returned': case 'exchanged': return '#ef4444';
      default: return '#6b7280';
    }
  };

  return (
    <View style={styles.statusCard}>
      <View style={styles.cardHeader}><Text>Challan Details</Text></View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Status:</Text>
        <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor()}20` }]}>
          <Text style={{ color: getStatusColor() }}>
            {status.replace('_', ' ')}
          </Text>
        </View>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Challan No:</Text>
        <Text style={styles.cardValue}>{challanNumber}</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Invoice No:</Text>
        <Text style={styles.cardValue}>{invoiceNumber}</Text>
      </View>
      <View style={[styles.cardRow, styles.cardRowLast]}>
        <Text style={styles.cardLabel}>Created Date:</Text>
        <Text style={styles.cardValue}>{formatDate(createdAt)}</Text>
      </View>
    </View>
  );
};

// --- MAIN PDF COMPONENT ---
interface ChallanPDFProps {
  data: HydratedChallanForPrint;
  logoData: LogoData | null;
}

export const ChallanPDF: React.FC<ChallanPDFProps> = ({ data, logoData }) => {
  const { invoice, items, branch } = data;
  const customer = invoice.customer;
  const detailedBranch = data.invoice_details?.branch;


  const branchAddress = detailedBranch?.address ?? (typeof data.branch === 'object' && data.branch !== null ? (data.branch as any).address : 'N/A');
  const branchPhone = detailedBranch?.phone_number ?? (typeof data.branch === 'object' && data.branch !== null ? (data.branch as any).phone_number : 'N/A');
  const headerAddress = branchAddress !== 'N/A' ? branchAddress : logoData?.companyAddress || 'N/A';
  const headerPhone = branchPhone !== 'N/A' ? branchPhone : logoData?.companyPhone || 'N/A';
  const companyName = logoData?.companyName ?? 'N/A';

  return (
    <Document title={`Challan ${data.id}`} author={companyName}>
      <Page size="A4" style={styles.page}>
        {/* Header - Exactly like RefundReceiptPDF */}
        <View style={styles.headerContainer}>
          <CompanyLogo logoData={logoData} />
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{companyName}</Text>
            <View style={styles.companyDetailRow}>
              <MapPinMinusIcon style={styles.iconStyle} />
              <Text style={styles.companyDetails}>
                {headerAddress}
              </Text>
            </View>
            <View style={styles.companyDetailRow}>
              <PhoneIcon style={styles.iconStyle} />
              <Text style={styles.companyDetails}>
                {headerPhone}
              </Text>
            </View>
          </View>
        </View>

        {/* Title */}
        <View style={styles.titleSection}>
          <Text style={styles.titleText}>DELIVERY CHALLAN</Text>
          <Text style={styles.subtitleText}>Goods Delivery Note</Text>
        </View>

        {/* ... rest of your existing content */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailsColumn}>
            <Text style={styles.sectionTitle}>Customer Information</Text>
            <DetailRow label="Customer Name" value={customer.customer_name} />
            <DetailRow label="Phone Number" value={customer.phone_number1} />
            <DetailRow label="Address" value={customer.address} />
          </View>
          <View style={styles.detailsColumn}>
            <Text style={styles.sectionTitle}>Order Details</Text>
            <DetailRow label="Invoice Number" value={invoice.invoice_number} />
            <DetailRow label="Challan Date" value={formatDate(data.created_at)} />
            <DetailRow label="Delivery Type" value={invoice.delivery_method || 'Standard'} />
          </View>
        </View>

        {/* Items Table */}
        <View>
          <Text style={styles.sectionTitle}>Items to Deliver</Text>
          <ItemsTable items={items} />
        </View>

        {/* Summary Section */}
        <View style={styles.summarySection}>
          <DeliveryInfoCard
            deliveryDate={data.delivery_date}
            deliveryAddress={invoice.shipping_address}
            notes={invoice.notes}
          />
          <StatusCard
            status={data.status}
            challanNumber={`CH-${data.id}`}
            invoiceNumber={invoice.invoice_number}
            createdAt={data.created_at}
          />
        </View>

        {/* Notes */}
        {invoice.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.sectionTitle}>Additional Notes</Text>
            <Text style={styles.notesText}>{invoice.notes}</Text>
          </View>
        )}

        {/* Signatures */}
        <View style={styles.signatureSection}>
          <View style={styles.signatureBlock}>
            <Text style={styles.signatureText}>Received By (Customer)</Text>
          </View>
          <View style={styles.signatureBlock}>
            <Text style={styles.signatureText}>Authorized Signature</Text>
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