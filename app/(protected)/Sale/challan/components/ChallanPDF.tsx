"use client";

import { Document, Page, Text, View, StyleSheet, Svg, Path, Circle } from '@react-pdf/renderer';
import { HydratedChallanForPrint } from '../types/challanTypes';
import { formatDate } from '@/lib/utils/utils';
import { CompanyLogo } from '@/app/(protected)/PrintData/componentsforprint/CompanyLogo';
import type { CompanyLogoData as TLogoData } from '@/app/(protected)/PrintData/actions'; // Using the same consistent type
import WatermarkSVG from '@/app/(protected)/PrintData/components/WatermarkSVG';

const formatDeliveryStatus = (status: string): string => {
  if (!status) return 'N/A';
  
  const statusMap: Record<string, string> = {
    'PAID_BY_CUSTOMER': 'Paid by Customer',
    'PAID_BY_COMPANY': 'Paid by Company',
    'NOT_PAID': 'Not Paid',
    'PARTIALLY_PAID': 'Partially Paid',
    'PENDING': 'Pending',
    'COMPLETED': 'Completed',
    'CANCELLED': 'Cancelled',
    'REFUNDED': 'Refunded',
    // Add other status mappings as needed
  };
  
  return statusMap[status] || status.replace(/_/g, ' ');
};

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
const SECONDARY_TEXT_COLOR = '#555';

const styles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 150,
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
  // Adjusted column widths for Challan's table
  colSl: { width: '8%', textAlign: 'center' },
  colSku: { width: '22%' },
  colDetails: { width: '55%' },
  colQty: { width: '15%', textAlign: 'center' },
  colNotes: { width: '23%' },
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
  // Reusing card styles for new components
  deliveryInfoCard: {
    width: '58%',
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 5,
    backgroundColor: 'transparent',
  },
  challanStatusCard: {
    width: '40%',
    border: `1pt solid ${BORDER_COLOR}`,
    borderRadius: 5,
    backgroundColor: 'transparent',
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
    alignItems: 'center',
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
    fontWeight: 'bold',
    textAlign: 'right'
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
    padding: 40,
  },
});

// --- REUSABLE COMPONENTS (Adapted for Challan Data) ---

const DeliverySummaryCard: React.FC<{ deliveryDate: string; deliveryAddress: string }> = ({ deliveryDate, deliveryAddress }) => (
  <View style={styles.deliveryInfoCard}>
    <View style={styles.cardHeader}><Text>Delivery Information</Text></View>
    <View style={styles.cardRow}>
      <Text style={styles.cardLabel}>Scheduled Delivery Date:</Text>
      <Text style={styles.cardValue}>{deliveryDate}</Text>
    </View>
    <View style={[styles.cardRow, styles.cardRowLast]}>
      <Text style={styles.cardLabel}>Shipping Address:</Text>
      <Text style={[styles.cardValue, { textAlign: 'left', flex: 1 }]}>{deliveryAddress}</Text>
    </View>
  </View>
);

const ChallanStatusCard: React.FC<{ status: string; }> = ({ status }) => (
  <View style={styles.challanStatusCard}>
    <View style={styles.cardHeader}>
      <Text>Challan Status</Text>
    </View>
    <View style={[styles.cardRow, styles.cardRowLast]}>
      <Text style={styles.cardLabel}>Current Status:</Text>
      <Text style={[styles.cardValue, { textTransform: 'capitalize' }]}>
        {status.replace(/_/g, ' ')}
      </Text>
    </View>
  </View>
);

const ItemsTable: React.FC<{ items: HydratedChallanForPrint['items'] }> = ({ items }) => (
  <View style={styles.tableBlock}>
    <View style={styles.tableHeader} fixed>
      <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colSl]}>SL#</Text>
      <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colSku]}>SKU</Text>
      <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colDetails]}>Item Details</Text>
      <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colQty]}>Quantity</Text>
      <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colNotes]}>Notes</Text>
    </View>
    {items.map((item, index) => (
      <View key={item.id} style={styles.tableRow} wrap={false}>
        <Text style={[styles.tableCell, styles.colSl]}>{index + 1}</Text>
        <Text style={[styles.tableCell, styles.colSku]}>{item.product_sku || 'N/A'}</Text>
        <Text style={[styles.tableCell, styles.colDetails]}>{item.product_name || 'N/A'}</Text>
        <Text style={[styles.tableCell, styles.colQty]}>{item.quantity}</Text>
        <Text style={[styles.tableCell, styles.colNotes]}>{item.notes || '-'}</Text>
      </View>
    ))}
  </View>
);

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

const ChallanInfoBlock: React.FC<{ 
  customerName: string; 
  customerPhone: string; 
  customerAddress: string; 
  challanNumber: string | number; 
  challanDate: string; 
  invoiceNumber: string; 
  deliveryStatus: string;  // ADD THIS
  branchName: string; 
}> = ({ 
  customerName, 
  customerPhone, 
  customerAddress, 
  challanNumber, 
  challanDate, 
  invoiceNumber, 
  deliveryStatus,
  branchName 
}) => (
  <View style={styles.infoBlock}>
    <View style={styles.infoColumn}>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Client Name</Text><Text style={styles.infoValue}>: {customerName}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Phone No</Text><Text style={styles.infoValue}>: {customerPhone}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Address</Text><Text style={styles.infoValue}>: {customerAddress}</Text></View>
    </View>
    <View style={styles.infoColumn}>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Challan No</Text><Text style={styles.infoValue}>: {challanNumber}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Challan Date</Text><Text style={styles.infoValue}>: {challanDate}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Invoice Ref.</Text><Text style={styles.infoValue}>: {invoiceNumber}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Branch</Text><Text style={styles.infoValue}>: {branchName}</Text></View>
      <View style={styles.infoRow}><Text style={styles.infoLabel}>Delivery Charges</Text><Text style={styles.infoValue}>: {deliveryStatus}</Text></View>
    </View>
  </View>
);

const NotesSection: React.FC<{ notes: string; }> = ({ notes }) => (
  notes ? (<View style={styles.notesSection} wrap={false}><Text style={styles.notesLabel}>Delivery Instructions / Notes:</Text><Text style={styles.notesContent}>{notes}</Text></View>) : null
);

const SignatureSection: React.FC = () => (
  <View style={styles.signatureSection} wrap={false}>
    <View style={styles.signatureBlock}><View style={styles.signatureLine} /><Text style={styles.signatureText}>Delivered By</Text></View>
    <View style={styles.signatureBlock}><View style={styles.signatureLine} /><Text style={styles.signatureText}>Received By (Customer)</Text></View>
  </View>
);


// --- MAIN CHALLAN PDF COMPONENT ---
interface ChallanPDFProps {
  data: HydratedChallanForPrint;
  logoData: TLogoData | null;
}

export const ChallanPDF: React.FC<ChallanPDFProps> = ({ data, logoData }) => {
  const customer = data.invoice.customer;
  const invoice = data.invoice;
  
  // Data Extraction
  const customerName = customer?.customer_name ?? 'N/A';
  const customerPhone = customer?.phone_number1 ?? 'N/A';
  const customerAddress = customer?.address ?? 'N/A';
  const branchName = data.branch?.name || 'Main Branch';
  const branchAddress = data.branch?.address || 'Default Address';
  const branchPhone = data.branch?.phone_number || 'Default Phone';

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Watermark />
        <HeaderBlock logoData={logoData} branchName={branchName} branchAddress={branchAddress} branchPhone={branchPhone} />
        <View style={styles.titleBlock}><Text style={styles.title}>DELIVERY CHALLAN</Text></View>
        <ChallanInfoBlock
          customerName={customerName}
          customerPhone={customerPhone}
          customerAddress={customerAddress}
          challanNumber={data.id}
          challanDate={formatDate(data.created_at)}
          invoiceNumber={invoice.invoice_number}
          deliveryStatus={formatDeliveryStatus(invoice.delivery_status || '')}  // Use the formatting function
          branchName={branchName}
        />
        <ItemsTable items={data.items} />
        <View style={styles.summarySection} wrap={false}>
          <DeliverySummaryCard
            deliveryDate={data.delivery_date ? formatDate(data.delivery_date) : 'Not Scheduled'}
            deliveryAddress={invoice.shipping_address || customerAddress}
          />
          <ChallanStatusCard status={data.status} />
        </View>
        <NotesSection notes={invoice.notes || ''} />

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