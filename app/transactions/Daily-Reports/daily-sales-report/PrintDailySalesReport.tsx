// app/transactions/reports/components/PrintDailySalesReport.tsx
"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { format } from "date-fns";
import styles from './PrintdailySaleReport.module.css';
import { Button } from "@/components/ui/button";
import { Printer, X, PhoneCall, MapPinCheck, Building2 } from "lucide-react";
import { DailySalesReport as DailySalesReportType } from "@/app/transactions/Daily-Reports/types/ReportTypes";
import { Organization } from "@/app/Settings/organization/types/organization";
import { API_MEDIA_URL } from "@/config/defaults";
import { formatCurrency } from "@/lib/utils/utils";
import { useAuth } from "@/context/AuthContext";

interface PrintDailySalesReportProps {
  onClose: () => void;
  reportData: DailySalesReportType | null;
  companyDetails: Organization | null;
  startDate: Date | undefined;
  endDate: Date | undefined;
  columnTotals: { [key: string]: number };
  sortedDates: string[];
}

const PrintDailySalesReport: React.FC<PrintDailySalesReportProps> = ({
  onClose,
  reportData,
  companyDetails,
  startDate,
  endDate,
  columnTotals,
  sortedDates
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

  if (!isMounted) {
    return null;
  }
  
  const logoUrl = companyDetails?.logo
    ? companyDetails.logo.startsWith('http')
      ? companyDetails.logo
      : `${API_MEDIA_URL}${companyDetails.logo}`
    : null;
    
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
        {reportData && (
          <div className={styles.reportWrapper}>
            <div className={styles.mainContent}>
              <div className={styles.header}>
                 {logoUrl && (
                    <div className={styles.logoContainer}>
                      <img
                        src={logoUrl}
                        alt={`${companyDetails?.name || 'Company'} Logo`}
                        className={styles.companyLogo}
                      />
                    </div>
                  )}
                <div className={styles.companyDetails}>
                  <div className={styles.companyNameGroup}>
                    <Building2 size={20} className={styles.icon} />
                    <h1 className={styles.companyNameText}>
                      {companyDetails?.name || 'Company Name'}
                    </h1>
                  </div>
                  <div className={styles.companyDetailGroup}>
                    <PhoneCall size={16} className={styles.icon} />
                    <p className={styles.companyDetailText}>
                      {user?.branch?.phone_number || companyDetails?.phone || 'N/A'}
                    </p>
                  </div>
                  <div className={styles.companyDetailGroup}>
                    <MapPinCheck size={16} className={styles.icon} />
                    <p className={styles.companyDetailText}>
                      {user?.branch?.name || companyDetails?.address || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              <h2 className={styles.reportTitle}>Daily Sales Report</h2>
              <p className={styles.reportDate}>
                {startDate && endDate
                  ? `${format(startDate, "MMM dd, yyyy")} - ${format(endDate, "MMM dd, yyyy")}`
                  : "Report Period"}
              </p>

              <table className={styles.reportTable}>
                <thead>
                  <tr>
                    <th className={styles.tableHeader}>Date</th>
                    {reportData.branches.map(branch => (
                      <th key={branch} className={`${styles.tableHeader} ${styles.textRight}`}>{branch}</th>
                    ))}
                    <th className={`${styles.tableHeader} ${styles.textRight}`}>Daily Total</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedDates.length > 0 ? (
                    sortedDates.map(date => {
                      const dailyTotal = reportData.branches.reduce((sum, branch) => sum + (reportData.daily_sales[date]?.[branch] || 0), 0);
                      return (
                        <tr key={date} className={styles.tableRow}>
                          <td className={styles.tableCell}>
                            {format(new Date(date), 'MMM dd, yyyy')}
                          </td>
                          {reportData.branches.map(branch => (
                            <td key={branch} className={`${styles.tableCell} ${styles.textRight}`}>
                              {formatCurrency(reportData.daily_sales[date]?.[branch])}
                            </td>
                          ))}
                          <td className={`${styles.tableCell} ${styles.textRight} ${styles.bold}`}>
                            {formatCurrency(dailyTotal)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr className={styles.tableRow}>
                      <td colSpan={(reportData.branches.length || 0) + 2} className={`${styles.tableCell} ${styles.textCenter}`}>
                        No sales data available for print.
                      </td>
                    </tr>
                  )}
                </tbody>
                {sortedDates.length > 0 && (
                  <tfoot>
                    <tr className={styles.tableFooterRow}>
                      <td className={`${styles.tableCell} ${styles.bold}`}>Total</td>
                      {reportData.branches.map(branch => (
                        <td key={branch} className={`${styles.tableCell} ${styles.textRight} ${styles.bold}`}>
                          {formatCurrency(columnTotals[branch])}
                        </td>
                      ))}
                      <td className={`${styles.tableCell} ${styles.textRight} ${styles.bold}`}>
                        {formatCurrency(columnTotals['grandTotal'])}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PrintDailySalesReport;