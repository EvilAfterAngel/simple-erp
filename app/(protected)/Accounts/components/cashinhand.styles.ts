import { StyleSheet } from '@react-pdf/renderer';

export const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#333',
    backgroundColor: '#FFFFFF',
  },
  // Header - Clean grayscale
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottom: '1px solid #eee',
    paddingBottom: 15,
    marginBottom: 20,
  },
  logoContainer: {
    width: 150,
  },
  logo: {
    width: 120,
    height: 'auto',
  },
  companyDetailsRight: {
    textAlign: 'right',
    maxWidth: '60%',
  },
  companyNameTextRight: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    color: '#000',
    marginBottom: 4,
  },
  companyDetailTextRight: {
    fontSize: 9,
    color: '#555',
    marginBottom: 2,
  },
  // Report Title
  reportTitle: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 5,
    textTransform: 'uppercase',
    color: '#000',
  },
  reportDate: {
    textAlign: 'center',
    fontSize: 10,
    color: '#666',
    marginBottom: 25,
  },
  // Grid Container (Matches Payslip logic)
  gridContainer: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 20,
  },
  gridItem: {
    flex: 1,
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    backgroundColor: '#f5f5f5', // Light gray bar
    padding: 6,
    marginBottom: 8,
    textTransform: 'uppercase',
    borderBottom: '1px solid #ddd',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottom: '1px solid #f9f9f9',
  },
  label: {
    fontSize: 9,
    color: '#666',
    fontFamily: 'Helvetica-Bold',
  },
  value: {
    fontSize: 9,
    color: '#000',
  },
  // Table Styles - Grayscale
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderTop: '1px solid #000',
    borderBottom: '1px solid #000',
    padding: 8,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    borderBottomStyle: 'solid',
    padding: 8,
    alignItems: 'center',
  },
  col1: { flex: 2, fontSize: 9, color: '#000' }, 
  col2: { flex: 1, textAlign: 'right', fontSize: 9, color: '#000' }, 
  col3: { flex: 1, textAlign: 'right', fontSize: 9, color: '#000' }, 
  col4: { flex: 1, textAlign: 'right', fontSize: 9, color: '#000' }, 
  col5: { flex: 1, textAlign: 'right', fontSize: 9, fontFamily: 'Helvetica-Bold' }, 
  
  headerText: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#000',
  },
  // Totals Row
  rowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 0,
    padding: 8,
    backgroundColor: '#f5f5f5',
    borderBottom: '1px solid #000',
  },
  amountTotal: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#000',
  },
  // Signature Section
  signatureSection: {
    marginTop: 60,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  signatureBox: {
    width: '28%',
    textAlign: 'center',
  },
  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: '#000',
    marginTop: 5,
    paddingTop: 5,
  },
  signatureText: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#333',
  },
  preparedByText: {
    fontSize: 9,
    fontFamily: 'Helvetica-Oblique',
    color: '#000',
    marginBottom: 2,
  }
});