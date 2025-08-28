"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintPayment-receipts.module.css";
import { Button } from "@/components/ui/button";
import { Printer, X, PhoneCall, MapPinCheck, Building2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import { preparePaymentReceiptPrintData } from "../actions/paymentreceiptsactions";
import * as T from '../types/paymentreceiptstypes';

interface PrintPaymentReceiptProps {
  params: { receiptId: string };
  onClose: () => void;
  API_BASE_URL: string; // Use the API_BASE_URL prop
}

const PrintPaymentReceipt: React.FC<PrintPaymentReceiptProps> = ({
  params,
  onClose,
  API_BASE_URL, // Destructure API_BASE_URL from props
}) => {
  const { receiptId } = params;
  const [data, setData] = useState<T.PaymentReceiptPrintData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    document.body.classList.add("print-preview-active");
    document.body.style.overflow = "hidden";

    const fetchData = async () => {
      try {
        setLoading(true);
        const printData = await preparePaymentReceiptPrintData(parseInt(receiptId, 10)); // Use preparePaymentReceiptPrintData
        setData(printData);
      } catch (err: any) {
        console.error("Error fetching receipt data:", err);
        setError(
          err.message || "Failed to prepare receipt data. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      document.body.classList.remove("print-preview-active");
      document.body.style.overflow = "";
    };
  }, [receiptId, API_BASE_URL]); // Add API_BASE_URL to the dependency array

  const handlePrint = () => {
    window.print();
  };

  if (!isMounted) {
    return null;
  }

  const overlayContainerClasses = `${styles.printOverlay} fixed inset-0 z-50 bg-gray-500/75 overflow-auto`;

  return createPortal(
    <div className={overlayContainerClasses}>
      <header className="no-print sticky top-0 z-20 flex h-12 items-center justify-between border-b bg-white/80 px-6 backdrop-blur-sm">
        <h2 className="text-xl font-semibold">Payment Receipt Preview</h2>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={onClose}>
            <X className="mr-2 h-4 w-4" /> Close
          </Button>
          <Button onClick={handlePrint} disabled={loading || !!error || !data}>
            <Printer className="mr-2 h-4 w-4" /> Print
          </Button>
        </div>
      </header>

      <div className={styles.a4Page}>
        {loading && <p className="text-center">Loading Receipt Data...</p>}
        {error && <p className="text-center text-red-600">Error: {error}</p>}

        {data && (
          <div className={styles.receiptWrapper}>
            <div className={styles.mainContent}>
              {/* Header Section */}
              <header className={styles.header}>
                <div className={styles.logoContainer}>
                  {/* Display the company logo */}
                  {data.organization.logo && (
                    <img
                      src={`${API_BASE_URL}${data.organization.logo}`}  // Use the API_BASE_URL prop here
                      alt="Company Logo"
                      className={styles.companyLogo}
                    />
                  )}
                </div>
                <div className={styles.companyDetails}>
                  <div className={styles.companyNameGroup}>
                    <Building2 size={20} className={styles.icon} />
                    <div>
                      <h1 className={styles.companyNameText}>
                        {data.organization.name}
                      </h1>
                    </div>
                  </div>
                  <div className={styles.companyDetailGroup}>
                    <PhoneCall size={16} className={styles.icon} />
                    <p className={styles.companyDetailText}>
                      <span>{data.organization.phone}</span>
                    </p>
                  </div>
                  <div className={styles.companyDetailGroup}>
                    <MapPinCheck size={16} className={styles.icon} />
                    <p className={styles.companyDetailText}>
                      <span>{data.organization.address}</span>
                    </p>
                  </div>
                </div>
              </header>

              {/* Title Section */}
              <h2 className={styles.title}>Payment Receipt</h2>

              {/* Meta Grid Section */}
              <div className={styles.receiptMetaGrid}>
                <div className={styles.metaItem}>
                  <label>Receipt Number:</label>
                  <span>{data.receipt.receipt_number}</span>
                </div>
                <div className={styles.metaItem}>
                  <label>Invoice Number:</label>
                  <span>{data.receipt.invoice_number}</span>
                </div>
                <div className={styles.metaItem}>
                  <label>Client:</label>
                  <span>{data.receipt.customer}</span>
                </div>
                <div className={styles.metaItem}>
                  <label>Branch:</label>
                  <span>{data.receipt.branch}</span>
                </div>
                <div className={styles.metaItem}>
                  <label>Amount:</label>
                  <span>{formatCurrency(parseFloat(data.receipt.amount))}</span>
                </div>
                <div className={styles.metaItem}>
                  <label>Payment Type:</label>
                  <span>{data.receipt.payment_type_name}</span>
                </div>
                <div className={styles.metaItem}>
                  <label>Issued By:</label>
                  <span>{data.receipt.issued_by}</span>
                </div>
                <div className={styles.metaItem}>
                  <label>Issued At:</label>
                  <span>{formatDate(data.receipt.issued_at)}</span>
                </div>
              </div>

              {/* Notes Section */}
              <div className={styles.notesSection}>
                <h3 className={styles.notesTitle}>Notes:</h3>
                <div className={styles.notesBox}>
                  <p>{data.receipt.notes || "---"}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PrintPaymentReceipt;