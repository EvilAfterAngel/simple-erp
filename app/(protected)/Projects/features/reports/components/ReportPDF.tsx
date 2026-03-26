// Projects/features/reports/components/ReportPDF.tsx
"use client";

import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer";
import { format } from "date-fns";
import { ProjectDashboardStats } from "../../../types/dashboard-types";
import { Project } from "../../../types/project-types";
import { BudgetRequisition } from "../../../types/requisition-types";
import { ProjectEntry } from "../../../types/entry-types";
import { formatCurrency, formatDate } from "@/lib/utils/utils";

const styles = StyleSheet.create({
    page: {
        padding: 40,
        fontFamily: "Helvetica",
        fontSize: 10,
        color: "#333",
        backgroundColor: "#FFFFFF",
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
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
        textAlign: "right",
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
        textAlign: "center",
        marginTop: 10,
        marginBottom: 5,
        textTransform: "uppercase",
        color: "#000",
    },
    reportDate: {
        textAlign: "center",
        fontSize: 10,
        color: "#666",
        marginBottom: 25,
    },
    section: {
        marginBottom: 15,
    },
    sectionTitle: {
        fontSize: 12,
        fontFamily: "Helvetica-Bold",
        backgroundColor: "#f5f5f5",
        padding: 6,
        marginBottom: 8,
        textTransform: "uppercase",
        borderBottom: "1px solid #ddd",
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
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
        flexDirection: "row",
        backgroundColor: "#f5f5f5",
        borderTop: "1px solid #000",
        borderBottom: "1px solid #000",
        padding: 8,
    },
    tableRow: {
        flexDirection: "row",
        borderBottomWidth: 1,
        borderBottomColor: "#eee",
        borderBottomStyle: "solid",
        padding: 8,
        alignItems: "center",
    },
    headerText: {
        fontSize: 9,
        fontFamily: "Helvetica-Bold",
        color: "#000",
    },
    footer: {
        marginTop: 40,
        borderTop: "1px solid #EEE",
        paddingTop: 10,
        textAlign: "center",
        fontSize: 8,
        color: "#999",
    },
});

interface ReportPDFProps {
    stats: ProjectDashboardStats;
    projects: Project[];
    requisitions: BudgetRequisition[];
    entries: ProjectEntry[];
    companyDetails: any;
    user: any;
    dateRange: { from: Date; to: Date };
}

export function ReportPDF({
    stats,
    projects,
    requisitions,
    entries,
    companyDetails,
    user,
    dateRange,
}: ReportPDFProps) {
    const logoUrl = companyDetails?.logo
        ? companyDetails.logo.startsWith("http")
            ? companyDetails.logo
            : `${process.env.NEXT_PUBLIC_API_URL}${companyDetails.logo}`
        : null;

    const filteredEntries = entries.filter(entry => {
        const entryDate = new Date(entry.created_at);
        return entryDate >= dateRange.from && entryDate <= dateRange.to;
    });

    const totalIncome = filteredEntries
        .filter(e => e.entry_type === "INCOME")
        .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

    const totalExpenses = filteredEntries
        .filter(e => e.entry_type === "EXPENSE")
        .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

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

                <Text style={styles.reportTitle}>PROJECT MANAGEMENT REPORT</Text>
                <Text style={styles.reportDate}>
                    Generated on {format(new Date(), "MMMM dd, yyyy HH:mm")}
                </Text>
                <Text style={styles.reportDate}>
                    Period: {format(dateRange.from, "MMM dd, yyyy")} - {format(dateRange.to, "MMM dd, yyyy")}
                </Text>

                {/* Summary Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Executive Summary</Text>
                    <View style={styles.row}>
                        <Text style={styles.label}>Total Projects:</Text>
                        <Text style={styles.value}>{stats.total_projects}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Active Projects:</Text>
                        <Text style={styles.value}>{stats.active_projects}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Pending Approval:</Text>
                        <Text style={styles.value}>{stats.pending_approval}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Completed Projects:</Text>
                        <Text style={styles.value}>{stats.completed_projects}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Total Income:</Text>
                        <Text style={styles.value}>{formatCurrency(totalIncome)}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Total Expenses:</Text>
                        <Text style={styles.value}>{formatCurrency(totalExpenses)}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Net Balance:</Text>
                        <Text style={styles.value}>{formatCurrency(totalIncome - totalExpenses)}</Text>
                    </View>
                </View>

                {/* Requisitions Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Requisition Summary</Text>
                    <View style={styles.tableHeader}>
                        <Text style={[{ flex: 2 }, styles.headerText]}>Title</Text>
                        <Text style={[{ flex: 2 }, styles.headerText]}>Project</Text>
                        <Text style={[{ flex: 1, textAlign: "right" }, styles.headerText]}>Amount</Text>
                        <Text style={[{ flex: 1 }, styles.headerText]}>Status</Text>
                    </View>
                    {requisitions.slice(0, 10).map((req) => (
                        <View key={req.id} style={styles.tableRow}>
                            <Text style={{ flex: 2, fontSize: 8 }}>{req.title}</Text>
                            <Text style={{ flex: 2, fontSize: 8 }}>
                                {typeof req.project === "object" ? (req.project as any).name : `Project #${req.project}`}
                            </Text>
                            <Text style={{ flex: 1, textAlign: "right", fontSize: 8 }}>
                                {formatCurrency(typeof req.requested_amount === "string" ? parseFloat(req.requested_amount) : req.requested_amount)}
                            </Text>
                            <Text style={{ flex: 1, fontSize: 8 }}>{req.status}</Text>
                        </View>
                    ))}
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text>This is a system-generated project management report.</Text>
                    <Text>Generated by: {user?.email || "System"}</Text>
                </View>
            </Page>
        </Document>
    );
}