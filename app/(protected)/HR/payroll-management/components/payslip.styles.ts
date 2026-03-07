import { StyleSheet } from '@react-pdf/renderer';

export const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontFamily: 'Helvetica',
    fontSize: 10,
  },
  
  // Enhanced Header Styles - Company details on far right
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 25,
    paddingBottom: 15,
    borderBottom: '1px solid #eee',
  },
  logoContainer: {
    width: 180,
    height: 60,
  },
  logo: {
    maxWidth: 180,
    maxHeight: 100,
    objectFit: 'contain',
  },
  // Company details on the far right
  companyDetailsRight: {
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    maxWidth: '60%',
  },
  companyNameTextRight: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    color: '#111',
    textAlign: 'right',
    marginBottom: 4,
  },
  companyDetailTextRight: {
    fontSize: 9,
    color: '#444',
    textAlign: 'right',
    marginBottom: 2,
  },
  
  // Report Title
  reportTitle: {
    fontSize: 22,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
    marginTop: 25,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: '#111',
  },
  
  // Section Styles
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 8,
    color: '#374151',
    backgroundColor: '#f3f4f6',
    padding: 5,
  },
  
  // Grid Layout
  gridContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  gridItem: {
    width: '48%',
  },
  
  // Row Styles
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottom: '1px solid #f3f4f6',
  },
  rowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    backgroundColor: '#f9fafb',
    marginTop: 5,
    paddingHorizontal: 10,
  },
  
  // Text Styles
  label: {
    fontSize: 10,
    color: '#6b7280',
  },
  value: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#1f2937',
  },
  valueAmount: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'right',
  },
  amountPositive: {
    color: '#059669',
  },
  amountNegative: {
    color: '#dc2626',
  },
  amountTotal: {
    color: '#1f2937',
  },
  
  // Table Styles
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f3f4f6',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderBottom: '1px solid #e5e7eb',
    fontFamily: 'Helvetica-Bold',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderBottom: '1px solid #f3f4f6',
  },
  col1: {
    width: '60%',
    fontSize: 9,
  },
  col2: {
    width: '20%',
    fontSize: 9,
    textAlign: 'center',
  },
  col3: {
    width: '20%',
    fontSize: 9,
    textAlign: 'right',
  },
  
  // Attendance Grid
  attendanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  
  // Net Pay Styles
  netPayRow: {
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    borderRadius: 4,
    padding: 10,
  },
  netPayLabel: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#1f2937',
  },
  netPayAmount: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#1f2937',
  },
  
  // Footer Styles - Matching PrintCashInHandReport
  printFooter: {
    paddingTop: 10,
    borderTop: '1px solid #eee',
    marginTop: 30,
    fontSize: 9,
    color: '#555',
  },
  signatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    textAlign: 'center',
    marginTop: 25,
    gap: 15,
  },
  signatureBox: {
    flex: 1,
  },
  signatureLine: {
    borderTop: '1px solid #333',
    marginTop: 35,
    paddingTop: 5,
    fontSize: 10,
    flexDirection: 'column',
  },
  signatureName: {
    color: '#555',
    marginBottom: 2,
    fontSize: 10,
    fontFamily: 'Helvetica-Oblique', // Italic style
  },
  signatureTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 9,
  },
  
  // Utility Classes
  textRight: {
    textAlign: 'right',
  },
  textCenter: {
    textAlign: 'center',
  },
  bold: {
    fontFamily: 'Helvetica-Bold',
  },
});