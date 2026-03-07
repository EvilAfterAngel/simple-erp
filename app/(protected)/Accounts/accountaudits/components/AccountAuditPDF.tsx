import React from 'react';
import { Document, Page, Text, View, Image } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import {
    AccountAudit,
    isTransactionForAudit,
    isAccountTransferForAudit,
    isGenericObjectDetails
} from '../types/auditTypes';
import { styles } from '@/app/(protected)/Accounts/components/cashinhand.styles';
import { Organization } from '@/app/(protected)/Settings/organization/types/organization';

interface AccountAuditPDFProps {
    reportData: AccountAudit[];
    companyDetails: Organization | null;
    user: any;
}
const getSafeAmount = (audit: AccountAudit): string => {
    const details = audit.content_object_details;
    if (!details) return '-';
    if (isTransactionForAudit(details)) return formatCurrency(details.amount);
    if (isAccountTransferForAudit(details)) return formatCurrency(details.amount);

    return '-';
};

const getPdfDetails = (audit: AccountAudit): string => {
    // 1. Check if the backend provided a human-readable details string in the changes JSON
    if (audit.changes?.details) return String(audit.changes.details);

    const details = audit.content_object_details;
    if (!details) return 'N/A';

    // 2. Narrow type to AccountTransfer
    if (isAccountTransferForAudit(details)) {
        return `Transfer: ${details.from_account_display} to ${details.to_account_display}`;
    }

    // 3. Narrow type to Transaction
    if (isTransactionForAudit(details)) {
        return `Txn: ${details.transaction_type} (${formatCurrency(details.amount)})`;
    }

    // 4. Fallback for generic objects (like CentralCashDeposit)
    if (isGenericObjectDetails(details)) {
        return details.str;
    }

    return 'System Log Entry';
};

export const AccountAuditPDF: React.FC<AccountAuditPDFProps> = ({
    reportData,
    companyDetails,
    user
}) => {
    const logoUrl = companyDetails?.logo ?
        (companyDetails.logo.startsWith('http') ? companyDetails.logo : `${process.env.NEXT_PUBLIC_API_URL}${companyDetails.logo}`)
        : null;

    return (
        <Document>
            <Page size="A4" orientation="landscape" style={styles.page}>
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

                <Text style={styles.reportTitle}>ACCOUNT AUDIT TRAIL</Text>
                <Text style={styles.reportDate}>Generated on {format(new Date(), 'MMMM dd, yyyy HH:mm')}</Text>

                {/* Info Grid */}
                <View style={styles.gridContainer}>
                    <View style={styles.gridItem}>
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Log Metadata</Text>
                            <View style={styles.row}>
                                <Text style={styles.label}>Requested By:</Text>
                                <Text style={styles.value}>{user?.email || 'System'}</Text>
                            </View>
                            <View style={styles.row}>
                                <Text style={styles.label}>Record Count:</Text>
                                <Text style={styles.value}>{reportData.length} Entries</Text>
                            </View>
                        </View>
                    </View>
                    <View style={styles.gridItem}>
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>System Info</Text>
                            <View style={styles.row}>
                                <Text style={styles.label}>Log Status:</Text>
                                <Text style={styles.value}>Verified Ledger</Text>
                            </View>
                            <View style={styles.row}>
                                <Text style={styles.label}>Export Date:</Text>
                                <Text style={styles.value}>{format(new Date(), 'dd-MM-yyyy')}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Table */}
                <View style={styles.section}>
                    <View style={styles.tableHeader}>
                        <Text style={[{ flex: 1.2, fontSize: 8, fontFamily: 'Helvetica-Bold' }]}>Timestamp</Text>
                        <Text style={[{ flex: 1, fontSize: 8, fontFamily: 'Helvetica-Bold' }]}>User</Text>
                        <Text style={[{ flex: 0.8, fontSize: 8, fontFamily: 'Helvetica-Bold' }]}>Action</Text>
                        <Text style={[{ flex: 0.8, fontSize: 8, fontFamily: 'Helvetica-Bold' }]}>Model</Text>
                        <Text style={[{ flex: 3, fontSize: 8, fontFamily: 'Helvetica-Bold' }]}>Details</Text>
                        <Text style={[{ flex: 1, fontSize: 8, fontFamily: 'Helvetica-Bold', textAlign: 'right' }]}>Amount</Text>
                    </View>

                    {reportData.map((audit) => (
                        <View key={audit.id} style={styles.tableRow}>

                            <Text style={{ flex: 1.2, fontSize: 7 }}>{formatDateTime(audit.timestamp)}</Text>

                            <Text style={{ flex: 1, fontSize: 7 }}>{audit.user || 'System'}</Text>

                            <Text style={{ flex: 0.8, fontSize: 7, textTransform: 'capitalize' }}>
                                {audit.action.replace('_', ' ')}
                            </Text>

                            <Text style={{ flex: 0.8, fontSize: 7, textTransform: 'capitalize' }}>
                                {audit.content_type_model}
                            </Text>

                            <Text style={{ flex: 3, fontSize: 7 }}>{getPdfDetails(audit)}</Text>

                            <Text style={{ flex: 1, fontSize: 7, textAlign: 'right' }}>
                                {getSafeAmount(audit)}
                            </Text>
                        </View>
                    ))}
                </View>

                {/* Footer */}
                <View style={{ marginTop: 20, borderTop: '1px solid #EEE', paddingTop: 10 }}>
                    <Text style={{ fontSize: 7, color: '#999', textAlign: 'center' }}>
                        This is a system-generated financial audit document.
                        Group: Lakh/Crore | Currency: BDT (Tk)
                    </Text>
                </View>
            </Page>
        </Document>
    );
};