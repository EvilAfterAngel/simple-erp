// app/(protected)/Inventory/purchaseorder/components/PurchaseOrderPDF.tsx
"use client";

import { Document, Page, Text, View, StyleSheet, Svg, Path, Circle } from '@react-pdf/renderer';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import type { HydratedPurchaseOrder } from '../types/purchaseOrderType';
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

  // Info Section (Supplier & PO Details)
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

  // Financial Summary Card
  financialSummaryCard: {
    width: '100%', // Use full width as there's only one card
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
const FinancialSummaryCard: React.FC<{
  totalValue: string;
  amountInWords: string;
}> = ({ totalValue, amountInWords }) => {
  return (
    <View style={styles.financialSummaryCard}>
      <View style={styles.cardHeader}><Text>Financial Summary</Text></View>

      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Total Order Value:</Text>
        <Text style={styles.cardValue}>Tk {formatCurrency(totalValue)}</Text>
      </View>

      <View style={[styles.cardRow, styles.cardRowLast]}>
        <Text style={styles.cardLabel}>Amount in Words:</Text>
        <Text style={styles.cardValue}>{amountInWords}</Text>
      </View>
    </View>
  );
};

// Main Content Component for first page(s)
const PurchaseOrderContent: React.FC<{
  purchaseOrder: HydratedPurchaseOrder;
  logoData: TLogoData | null;
  supplierName: string;
  supplierAddress: string;
  supplierPhone: string;
  warehouseName: string;
  warehouseAddress: string;
  warehousePhone: string;
  issuedByName: string;
  totalValue: string;
  amountInWords: string;
}> = ({
  purchaseOrder,
  logoData,
  supplierName,
  supplierAddress,
  supplierPhone,
  warehouseName,
  warehouseAddress,
  warehousePhone,
  issuedByName,
  totalValue,
  amountInWords,
}) => {
    return (
      // Use wrap={false} to prevent this content block from splitting across pages
      <View wrap={false}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <CompanyLogo 
              companyName={logoData?.companyName} 
              logoUrl={logoData?.logoUrl} 
          />
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{logoData?.companyName || 'Company Name N/A'}</Text>
            <View style={styles.companyDetailRow}>
              <MapPinIcon style={styles.iconStyle} />
              <Text style={styles.companyDetails}>
                {warehouseAddress || 'N/A'}
              </Text>
            </View>
            <View style={styles.companyDetailRow}>
              <PhoneIcon style={styles.iconStyle} />
              <Text style={styles.companyDetails}>
                {warehousePhone || 'N/A'}
              </Text>
            </View>
          </View>
        </View>

        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>PURCHASE ORDER</Text>
          <View style={styles.titleUnderline} />
        </View>

        {/* Supplier & PO Info */}
        <View style={styles.infoContainer}>
          <View style={styles.infoColumn}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Supplier</Text>
              <Text style={styles.infoValue}>: {supplierName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Address</Text>
              <Text style={styles.infoValue}>: {supplierAddress}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phone No</Text>
              <Text style={styles.infoValue}>: {supplierPhone}</Text>
            </View>
          </View>
          <View style={styles.infoColumn}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>PO No</Text>
              <Text style={styles.infoValue}>: {purchaseOrder.order_number}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Order Date</Text>
              <Text style={styles.infoValue}>: {purchaseOrder.order_date}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Delivery Date</Text>
              <Text style={styles.infoValue}>: {purchaseOrder.estimated_delivery_date || 'N/A'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Status</Text>
              <Text style={styles.infoValue}>: {purchaseOrder.status.toUpperCase()}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Prepared By</Text>
              <Text style={styles.infoValue}>: {issuedByName}</Text>
            </View>
          </View>
        </View>

        {/* Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colSl]}>SL#</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colSku]}>SKU</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colDetails]}>Item Details</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colPrice]}>Unit Cost</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colQty]}>Quantity</Text>
            <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colTotal]}>Total Cost</Text>
          </View>
          {/* Table rows can wrap to the next page if needed */}
          {purchaseOrder.details.map((item, index) => (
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
            <Text style={styles.tableTotalLabelCell}>Total Value</Text>
            <Text style={styles.tableTotalValueCell}>Tk {formatCurrency(totalValue)}</Text>
          </View>
        </View>

        {/* Summary Section - Financials */}
        <View style={styles.summarySection}>
          <FinancialSummaryCard
            totalValue={totalValue}
            amountInWords={amountInWords}
          />
        </View>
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
          <Text style={styles.signatureText}>Approved By</Text>
        </View>
      </View>
    </View>
  );
};

// --- MAIN PURCHASE ORDER PDF COMPONENT ---
interface PurchaseOrderPDFProps {
  purchaseOrder: HydratedPurchaseOrder;
  logoData: TLogoData | null;
}

export const PurchaseOrderPDF = ({ purchaseOrder, logoData }: PurchaseOrderPDFProps) => {
  const supplierName = purchaseOrder.supplier?.supplier_name ?? 'N/A';
  const supplierAddress = purchaseOrder.supplier?.supplier_address ?? 'N/A';
  const supplierPhone = purchaseOrder.supplier?.supplier_telephone_number ?? 'N/A';

  const warehouseName = purchaseOrder.warehouse?.warehouse_name ?? 'N/A';
  const warehouseAddress = purchaseOrder.warehouse?.warehouse_address ?? 'N/A';
  const warehousePhone = purchaseOrder.warehouse?.warehouse_telephone_number ?? 'N/A';

  const issuedByName = purchaseOrder.created_by?.full_name || purchaseOrder.created_by?.email || 'N/A';

  // Calculate totals for the PDF
  const totalValue = purchaseOrder.total_value;

  // Amount in words for the total value
  const amountInWords = numberToWords(parseFloat(totalValue));

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PurchaseOrderContent
          purchaseOrder={purchaseOrder}
          logoData={logoData}
          supplierName={supplierName}
          supplierAddress={supplierAddress}
          supplierPhone={supplierPhone}
          warehouseName={warehouseName}
          warehouseAddress={warehouseAddress}
          warehousePhone={warehousePhone}
          issuedByName={issuedByName}
          totalValue={totalValue}
          amountInWords={amountInWords}
        />

        <LastPageContent />
        
        <View style={styles.fixedFooter} fixed>
          <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};