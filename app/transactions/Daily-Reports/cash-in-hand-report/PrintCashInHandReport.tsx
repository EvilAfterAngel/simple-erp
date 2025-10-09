// app/transactions/reports/components/PrintCashInHandReport.tsx

"use client";

import React, { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintCashInHand.module.css"; // Ensure this CSS module contains the required styles
import { Button } from "@/components/ui/button";
import { Printer, X, PhoneCall, MapPinCheck, Building2 } from "lucide-react";
import type { CashInHandEntry } from '@/app/transactions/Daily-Reports/types/ReportTypes';
import { format } from 'date-fns';
import { API_MEDIA_URL } from "@/config/defaults";
import { Organization } from "@/app/Settings/organization/types/organization";
import { useAuth } from "@/context/AuthContext";

interface PrintCashInHandReportProps {
  onClose: () => void;
  reportData: CashInHandEntry[] | null;
  companyDetails: Organization | null;
  selectedDate: Date | undefined;
  totals: {
    opening: number;
    received: number;
    deposited: number;
    closing: number;
  };
}

// A robust number formatter similar to formatCurrency
const formatNumber = (amount: number | null | undefined) => {
  if (amount === null || typeof amount === 'undefined') {
    return '0.00';
  }
  return new Intl.NumberFormat('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const PrintCashInHandReport: React.FC<PrintCashInHandReportProps> = ({
  onClose,
  reportData,
  companyDetails,
  selectedDate,
  totals
}) => {
  const [isMounted, setIsMounted] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    setIsMounted(true);
    document.body.classList.add("print-preview-active");
    document.body.style.overflow = "hidden";

    return () => {
      document.body.classList.remove("print-preview-active");
      document.body.style.overflow = "";
    };
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const logoUrl = useMemo(() => {
    if (!companyDetails?.logo) return null;
    return companyDetails.logo.startsWith('http')
      ? companyDetails.logo
      : `${API_MEDIA_URL}${companyDetails.logo}`;
  }, [companyDetails]);

  if (!isMounted) {
    return null;
  }

  const overlayContainerClasses = `${styles.printOverlay} fixed inset-0 z-50 bg-gray-500/75 overflow-auto`;

  return createPortal(
    <div className={overlayContainerClasses}>
      <header className="no-print sticky top-0 z-20 flex h-12 items-center justify-between border-b bg-white/80 px-6 backdrop-blur-sm">
        <h2 className="text-xl font-semibold">Print Preview</h2>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={onClose}>
            <X className="mr-2 h-4 w-4" /> Close
          </Button>
          <Button onClick={handlePrint} disabled={!reportData}>
            <Printer className="mr-2 h-4 w-4" /> Print
          </Button>
        </div>
      </header>

      <div className={styles.a4Page}>
        {reportData && companyDetails && (
          <div className={styles.reportWrapper}>
            <div className={styles.mainContent}>
              <div className={styles.header}>
                {logoUrl && (
                  <div className={styles.logoContainer}>
                    <img
                      src={logoUrl}
                      alt={`${companyDetails.name} Logo`}
                      className={styles.companyLogo}
                    />
                  </div>
                )}
                <div className={styles.companyDetails}>
                  <div className={styles.companyNameGroup}>
                    <Building2 size={20} className={styles.icon} />
                    <h1 className={styles.companyNameText}>
                      {companyDetails.name}
                    </h1>
                  </div>
                  <div className={styles.companyDetailGroup}>
                    <PhoneCall size={16} className={styles.icon} />
                    <p className={styles.companyDetailText}>
                      {user?.branch?.phone_number || companyDetails.phone || 'N/A'}
                    </p>
                  </div>
                  <div className={styles.companyDetailGroup}>
                    <MapPinCheck size={16} className={styles.icon} />
                    <p className={styles.companyDetailText}>
                      {user?.branch?.name || companyDetails.address}
                    </p>
                  </div>
                </div>
              </div>

              <h2 className={styles.reportTitle}>Cash in Hand Report</h2>
              <p className={styles.reportDate}>
                {selectedDate ? `As of ${format(selectedDate, 'MMMM dd, yyyy')}` : "Report Period"}
              </p>

              <table className={styles.reportTable}>
                <thead>
                  <tr>
                    <th className={styles.tableHeader}>Branch</th>
                    <th className={`${styles.tableHeader} ${styles.textRight}`}>Opening Balance</th>
                    <th className={`${styles.tableHeader} ${styles.textRight}`}>Received</th>
                    <th className={`${styles.tableHeader} ${styles.textRight}`}>Deposited</th>
                    <th className={`${styles.tableHeader} ${styles.textRight}`}>Closing Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.length > 0 ? (
                    reportData.map(entry => (
                      <tr key={entry.branch} className={styles.tableRow}>
                        <td className={styles.tableCell}>{entry.branch}</td>
                        <td className={`${styles.tableCell} ${styles.textRight}`}>{formatNumber(entry.opening_balance)}</td>
                        <td className={`${styles.tableCell} ${styles.textRight}`}>{formatNumber(entry.received_amount)}</td>
                        <td className={`${styles.tableCell} ${styles.textRight}`}>{formatNumber(entry.deposit_amount)}</td>
                        <td className={`${styles.tableCell} ${styles.textRight} ${styles.bold}`}>{formatNumber(entry.closing_balance)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr className={styles.tableRow}>
                      <td colSpan={5} className={`${styles.tableCell} ${styles.textCenter}`}>
                        No cash in hand data available for print.
                      </td>
                    </tr>
                  )}
                </tbody>
                {reportData.length > 0 && (
                  <tfoot>
                    <tr className={styles.tableFooterRow}>
                      <td className={`${styles.tableCell} ${styles.bold}`}>Total</td>
                      <td className={`${styles.tableCell} ${styles.textRight} ${styles.bold}`}>{formatNumber(totals.opening)}</td>
                      <td className={`${styles.tableCell} ${styles.textRight} ${styles.bold}`}>{formatNumber(totals.received)}</td>
                      <td className={`${styles.tableCell} ${styles.textRight} ${styles.bold}`}>{formatNumber(totals.deposited)}</td>
                      <td className={`${styles.tableCell} ${styles.textRight} ${styles.bold}`}>{formatNumber(totals.closing)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            <footer className={styles.printFooter}>
              <div className={styles.signatures}>
                <div className={styles.signatureBox}>
                  <div className={styles.signatureLine}>
                    <span className={styles.signatureName}>
                      {user?.full_name || 'N/A'}
                    </span>
                    <span className={styles.signatureTitle}>Prepared By</span>
                  </div>
                </div>
                <div className={styles.signatureBox}>
                  <div className={styles.signatureLine}>
                    <span className={styles.signatureName}>&nbsp;</span>
                    <span className={styles.signatureTitle}>Checked By</span>
                  </div>
                </div>
                <div className={styles.signatureBox}>
                  <div className={styles.signatureLine}>
                    <span className={styles.signatureName}>&nbsp;</span>
                    <span className={styles.signatureTitle}>Approved By</span>
                  </div>
                </div>
              </div>
            </footer>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PrintCashInHandReport;