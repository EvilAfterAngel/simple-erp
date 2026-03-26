// app/(protected)/Accounts/features/audits/components/AuditPDF.tsx
"use client";

import { Document, Page, Text, View, Image } from "@react-pdf/renderer";
import { format } from "date-fns";
import { AccountAudit } from "../../types/account-types";

const styles = {
    page: {
        padding: 40,
        fontFamily: "Helvetica",
        fontSize: 10,
        color: "#333",
        backgroundColor: "#FFFFFF",
    },
    header: {
        flexDirection: "row" as const,
        justifyContent: "space-between" as const,
        borderBottom: "1px solid #eee",
        paddingBottom: 15,
        marginBottom: 20,
    },
    logoContainer: {
        width: 150,
    },
    logo: {
        width: 120,
        height: "auto",
    },
    companyDetailsRight: {
        textAlign: "right" as const,
        maxWidth: "60%",
    },
    companyNameTextRight: {
        fontSize: 14,
        fontFamily: "Helvetica-Bold",
        color: "#000",
        marginBottom: 4,
    },
    companyDetailTextRight: {
        fontSize: 9,
        color: "#555",
        marginBottom: 2,
    },
    reportTitle: {
        fontSize: 18,
        fontFamily: "Helvetica-Bold",
        textAlign: "center" as const,
        marginTop: 10,
        marginBottom: 5,
        textTransform: "uppercase" as const,
        color: "#000",
    },
    reportDate: {
        textAlign: "center" as const,
        fontSize: 10,
        color: "#666",
        marginBottom: 25,
    },
    gridContainer: {
        flexDirection: "row" as const,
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
        fontFamily: "Helvetica-Bold",
        backgroundColor: "#f5f5f5",
        padding: 6,
        marginBottom: 8,
        textTransform: "uppercase" as const,
        borderBottom: "1px solid #ddd",
    },
    row: {
        flexDirection: "row" as const,
        justifyContent: "space-between" as const,
        paddingVertical: 4,
        borderBottom: "1px solid #f9f9f9",
    },
    label: {
        fontSize: 9,
        color: "#666",
        fontFamily: "Helvetica-Bold",
    },
    value: {
        fontSize: 9,
        color: "#000",
    },
    tableHeader: {
        flexDirection: "row" as const,
        backgroundColor: "#f5f5f5",
        borderTop: "1px solid #000",
        borderBottom: "1px solid #000",
        padding: 8,
    },
    tableRow: {
        flexDirection: "row" as const,
        borderBottomWidth: 1,
        borderBottomColor: "#eee",
        borderBottomStyle: "solid" as const,
        padding: 8,
        alignItems: "center" as const,
    },
    headerText: {
        fontSize: 9,
        fontFamily: "Helvetica-Bold",
        color: "#000",
    },
};

const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-BD", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const formatCurrency = (amount: any): string => {
    if (!amount) return "-";
    const num = typeof amount === "string" ? parseFloat(amount) : amount;
    if (isNaN(num)) return "-";
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(num);
};

const getActionColor = (action: string): string => {
    switch (action) {
        case "created":
            return "#10b981";
        case "updated":
            return "#3b82f6";
        case "deleted":
            return "#ef4444";
        case "status_changed":
            return "#f59e0b";
        default:
            return "#6b7280";
    }
};

interface AuditPDFProps {
    reportData: AccountAudit[];
    companyDetails: any;
    user: any;
}

export function AuditPDF({ reportData, companyDetails, user }: AuditPDFProps) {
    const logoUrl = companyDetails?.logo
        ? companyDetails.logo.startsWith("http")
            ? companyDetails.logo
            : `${process.env.NEXT_PUBLIC_API_URL}${companyDetails.logo}`
        : null;

    const getSafeAmount = (audit: AccountAudit): string => {
        const details = audit.content_object_details;
        if (!details) return "-";
        if (details && typeof details === "object" && "amount" in details) {
            return formatCurrency((details as any).amount);
        }
        return "-";
    };

    const getDetailsText = (audit: AccountAudit): string => {
        if (audit.changes?.details) return String(audit.changes.details);
        const details = audit.content_object_details;
        if (!details) return "N/A";

        if (details && typeof details === "object") {
            if ("from_account_display" in details && "to_account_display" in details) {
                return `Transfer: ${(details as any).from_account_display} to ${(details as any).to_account_display}`;
            }
            if ("transaction_type" in details && "amount" in details) {
                return `Txn: ${(details as any).transaction_type} (${formatCurrency((details as any).amount)})`;
            }
            if ("str" in details) return (details as any).str;
        }
        return "System Log Entry";
    };

    return (
        <Document>
            <Page size="A4" orientation="landscape" style={styles.page}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        {logoUrl && <Image src={logoUrl} style={styles.logo} cache={false} />}
                    </View>
                    <View style={styles.companyDetailsRight}>
                        <Text style={styles.companyNameTextRight}>{companyDetails?.name || "N/A"}</Text>
                        <Text style={styles.companyDetailTextRight}>Phone: {companyDetails?.phone || "N/A"}</Text>
                        <Text style={styles.companyDetailTextRight}>Address: {companyDetails?.address || "N/A"}</Text>
                    </View>
                </View>

                <Text style={styles.reportTitle}>ACCOUNT AUDIT TRAIL</Text>
                <Text style={styles.reportDate}>Generated on {format(new Date(), "MMMM dd, yyyy HH:mm")}</Text>

                {/* Info Grid */}
                <View style={styles.gridContainer}>
                    <View style={styles.gridItem}>
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Log Metadata</Text>
                            <View style={styles.row}>
                                <Text style={styles.label}>Requested By:</Text>
                                <Text style={styles.value}>{user?.email || "System"}</Text>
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
                                <Text style={styles.value}>{format(new Date(), "dd-MM-yyyy")}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Table */}
                <View style={styles.section}>
                    <View style={styles.tableHeader}>
                        <Text style={[{ flex: 1.2 }, styles.headerText]}>Timestamp</Text>
                        <Text style={[{ flex: 1 }, styles.headerText]}>User</Text>
                        <Text style={[{ flex: 0.8 }, styles.headerText]}>Action</Text>
                        <Text style={[{ flex: 0.8 }, styles.headerText]}>Model</Text>
                        <Text style={[{ flex: 3 }, styles.headerText]}>Details</Text>
                        <Text style={[{ flex: 1, textAlign: "right" }, styles.headerText]}>Amount</Text>
                    </View>

                    {reportData.map((audit) => (
                        <View key={audit.id} style={styles.tableRow}>
                            <Text style={{ flex: 1.2, fontSize: 7 }}>{formatDateTime(audit.timestamp)}</Text>
                            <Text style={{ flex: 1, fontSize: 7 }}>{audit.user || "System"}</Text>
                            <Text style={{ flex: 0.8, fontSize: 7, textTransform: "capitalize" }}>
                                {audit.action.replace(/_/g, " ")}
                            </Text>
                            <Text style={{ flex: 0.8, fontSize: 7, textTransform: "capitalize" }}>
                                {audit.content_type_model}
                            </Text>
                            <Text style={{ flex: 3, fontSize: 7 }}>{getDetailsText(audit)}</Text>
                            <Text style={{ flex: 1, fontSize: 7, textAlign: "right" }}>{getSafeAmount(audit)}</Text>
                        </View>
                    ))}
                </View>

                {/* Footer */}
                <View style={{ marginTop: 20, borderTop: "1px solid #EEE", paddingTop: 10 }}>
                    <Text style={{ fontSize: 7, color: "#999", textAlign: "center" }}>
                        This is a system-generated financial audit document.
                        Group: Lakh/Crore | Currency: BDT (Tk)
                    </Text>
                </View>
            </Page>
        </Document>
    );
}