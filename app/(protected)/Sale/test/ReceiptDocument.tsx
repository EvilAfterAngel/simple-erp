// app/(protected)/Sale/test/ReceiptDocument.tsx

import { Page, Text, View, Document, StyleSheet, Font } from '@react-pdf/renderer';

// --- Utility Functions ---
// We need these formatters inside the PDF file as well.
const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true
    });
};
const formatCurrency = (amount: string | number) => {
    return `$${parseFloat(String(amount)).toFixed(2)}`;
};

// Define the props for this component
interface ReceiptDocumentProps {
  receipt: any;
}

// Define the styles for the PDF
const styles = StyleSheet.create({
  page: { padding: 30, fontFamily: 'Helvetica', fontSize: 11, color: '#333' },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, borderBottom: '1px solid #eaeaea', paddingBottom: 10 },
  headerText: { fontSize: 16, fontWeight: 'bold' },
  headerDate: { fontSize: 10, color: '#666' },
  grid: { flexDirection: 'row', justifyContent: 'space-between' },
  column: { width: '48%' },
  item: { marginBottom: 12 },
  label: { fontSize: 9, color: '#666', textTransform: 'uppercase' },
  value: { fontSize: 12 },
  valueBold: { fontSize: 12, fontWeight: 'bold' },
  amount: { fontSize: 20, fontWeight: 'bold', color: '#007bff' },
  notesSection: { marginTop: 20, paddingTop: 10, borderTop: '1px solid #eaeaea' },
  notesText: { fontSize: 10, fontStyle: 'italic' },
});

export const ReceiptDocument = ({ receipt }: ReceiptDocumentProps) => {
  const customerName = receipt.customer.split(' (')[0];
  const issuedByName = receipt.issued_by.split(' (')[0];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerText}>Receipt #{receipt.receipt_number}</Text>
          <Text style={styles.headerDate}>{formatDateTime(receipt.issued_at)}</Text>
        </View>
        <View style={styles.grid}>
          {/* Left Column */}
          <View style={styles.column}>
            <View style={styles.item}><Text style={styles.label}>Invoice Number</Text><Text style={styles.valueBold}>{receipt.invoice_number}</Text></View>
            <View style={styles.item}><Text style={styles.label}>Customer</Text><Text style={styles.valueBold}>{customerName}</Text></View>
            <View style={styles.item}><Text style={styles.label}>Branch</Text><Text style={styles.value}>{receipt.branch}</Text></View>
          </View>
          {/* Right Column */}
          <View style={styles.column}>
            <View style={styles.item}><Text style={styles.label}>Amount</Text><Text style={styles.amount}>{formatCurrency(receipt.amount)}</Text></View>
            <View style={styles.item}><Text style={styles.label}>Refund Method</Text><Text style={styles.value}>{receipt.refund_method.toUpperCase()}</Text></View>
            <View style={styles.item}><Text style={styles.label}>Issued By</Text><Text style={styles.value}>{issuedByName}</Text></View>
          </View>
        </View>
        {receipt.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.label}>Notes</Text>
            <Text style={styles.notesText}>{receipt.notes}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
};