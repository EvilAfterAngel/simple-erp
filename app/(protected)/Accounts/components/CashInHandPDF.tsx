import React from 'react';
import { Document, Page, Text, View, Image } from '@react-pdf/renderer';
import { Organization } from "@/app/(protected)/Settings/organization/types/organization";
import { format } from 'date-fns';
import { CashInHandEntry } from '../daily-reports/types/ReportTypes';
import { styles } from './cashinhand.styles';

interface CashInHandPDFProps {
  reportData: CashInHandEntry[];
  companyDetails: Organization | null;
  selectedDate: Date;
  totals: {
    opening: number;
    received: number;
    deposited: number;
    closing: number;
  };
  user: any;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const CashInHandPDF: React.FC<CashInHandPDFProps> = ({
  reportData,
  companyDetails,
  selectedDate,
  totals,
  user
}) => {
  const getLogoUrl = () => {
    if (!companyDetails?.logo) return null;
    if (companyDetails.logo.startsWith('http')) return companyDetails.logo;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const cleanPath = companyDetails.logo.startsWith('/') ? companyDetails.logo : `/${companyDetails.logo}`;
    return `${cleanBase}${cleanPath}`;
  };

  const logoUrl = getLogoUrl();

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            {logoUrl && <Image src={logoUrl} style={styles.logo} cache={false} />}
          </View>
          <View style={styles.companyDetailsRight}>
            <Text style={styles.companyNameTextRight}>{companyDetails?.name || 'N/A'}</Text>
            <Text style={styles.companyDetailTextRight}>Phone: {user?.branch?.phone_number || companyDetails?.phone || 'N/A'}</Text>
            <Text style={styles.companyDetailTextRight}>Address: {user?.branch?.name || companyDetails?.address || 'N/A'}</Text>
          </View>
        </View>

        <Text style={styles.reportTitle}>CASH IN HAND REPORT</Text>
        <Text style={styles.reportDate}>As of {format(selectedDate, 'MMMM dd, yyyy')}</Text>

        {/* Info Grid */}
        <View style={styles.gridContainer}>
          <View style={styles.gridItem}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>General Info</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Report Date:</Text>
                <Text style={styles.value}>{format(selectedDate, 'dd-MM-yyyy')}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Currency:</Text>
                <Text style={styles.value}>BDT</Text>
              </View>
            </View>
          </View>
          <View style={styles.gridItem}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Prepared By</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Officer:</Text>
                <Text style={styles.value}>{user?.full_name || 'System'}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Print Time:</Text>
                <Text style={styles.value}>{format(new Date(), 'hh:mm a')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Table */}
        <View style={styles.section}>
          <View style={styles.tableHeader}>
            <Text style={[styles.col1, styles.headerText]}>Branch</Text>
            <Text style={[styles.col2, styles.headerText]}>Opening</Text>
            <Text style={[styles.col3, styles.headerText]}>Received</Text>
            <Text style={[styles.col4, styles.headerText]}>Deposited</Text>
            <Text style={[styles.col5, styles.headerText]}>Closing</Text>
          </View>

          {reportData.map((entry) => (
            <View key={entry.branch} style={styles.tableRow}>
              <Text style={styles.col1}>{entry.branch}</Text>
              <Text style={styles.col2}>{formatCurrency(entry.opening_balance)}</Text>
              <Text style={styles.col3}>{formatCurrency(entry.received_amount)}</Text>
              <Text style={styles.col4}>{formatCurrency(entry.deposit_amount)}</Text>
              <Text style={styles.col5}>{formatCurrency(entry.closing_balance)}</Text>
            </View>
          ))}

          {/* Totals Row */}
          <View style={styles.rowTotal}>
            <Text style={[styles.col1, styles.amountTotal]}>Grand Total</Text>
            <Text style={styles.col2}>{formatCurrency(totals.opening)}</Text>
            <Text style={styles.col3}>{formatCurrency(totals.received)}</Text>
            <Text style={styles.col4}>{formatCurrency(totals.deposited)}</Text>
            <Text style={styles.col5}>{formatCurrency(totals.closing)}</Text>
          </View>
        </View>

        {/* Signatures */}
        <View style={styles.signatureSection}>
          <View style={styles.signatureBox}>
            <Text style={styles.preparedByText}>{user?.full_name || ' '}</Text>
            <View style={styles.signatureLine}>
              <Text style={styles.signatureText}>Prepared By</Text>
            </View>
          </View>
          <View style={styles.signatureBox}>
            <View style={{ height: 11 }} />
            <View style={styles.signatureLine}>
              <Text style={styles.signatureText}>Checked By</Text>
            </View>
          </View>
          <View style={styles.signatureBox}>
            <View style={{ height: 11 }} />
            <View style={styles.signatureLine}>
              <Text style={styles.signatureText}>Approved By</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
};