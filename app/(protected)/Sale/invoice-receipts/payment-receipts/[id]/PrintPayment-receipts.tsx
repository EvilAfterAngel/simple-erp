"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintPayment-receipts.module.css";
import { Button } from "@/components/ui/button";
import { Printer, X, PhoneCall, MapPinCheck, Building2 } from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";
import { preparePaymentReceiptPrintData } from "../actions/paymentreceiptsactions";
import * as T from '../types/paymentreceiptstypes';
import { API_MEDIA_URL } from "@/config/defaults";

interface PrintPaymentReceiptProps {
  params: { receiptId: string };
  onClose: () => void;
}

const extractName = (str: string) => str.split(' (')[0];

// Format account details for display (without account number)
const formatAccountDetails = (accountDetails: T.AccountDetails) => {
  if (!accountDetails) return 'N/A';
  
  const { type, details } = accountDetails;
  
  switch (type) {
    case 'Bank Account':
      return details.bank_details?.name || details.account_name;
    case 'Cash Account':
      return details.account_name;
    case 'MFS Account':
      return details.account_name;
    default:
      return details.account_name;
  }
};

const PrintPaymentReceipt: React.FC<PrintPaymentReceiptProps> = ({
  params,
  onClose,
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
        const printData = await preparePaymentReceiptPrintData(parseInt(receiptId, 10));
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
  }, [receiptId]);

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

        {data && (() => {
          const { organization, receipt, invoice } = data;
          
          const logoUrl = organization.logo
            ? organization.logo.startsWith('http')
              ? organization.logo
              : `${API_MEDIA_URL}${organization.logo}`
            : null;

          return (
            <div className={styles.receiptWrapper}>
              <div className={styles.mainContent}>
                <header className={styles.header}>
                  {logoUrl && (
                    <div className={styles.logoContainer}>
                      <img
                        src={logoUrl}
                        alt="Company Logo"
                        className={styles.companyLogo}
                      />
                    </div>
                  )}
                  <div className={styles.companyDetails}>
                    <div className={styles.companyNameGroup}>
                      <Building2 size={20} className={styles.icon} />
                      <div>
                        <h1 className={styles.companyNameText}>
                          {organization.name}
                        </h1>
                      </div>
                    </div>
                    <div className={styles.companyDetailGroup}>
                      <PhoneCall size={16} className={styles.icon} />
                      <p className={styles.companyDetailText}>
                        <span>{invoice.branch.phone_number}</span>
                      </p>
                    </div>
                    <div className={styles.companyDetailGroup}>
                      <MapPinCheck size={16} className={styles.icon} />
                      <p className={styles.companyDetailText}>
                        <span>{invoice.branch.name}</span>
                      </p>
                    </div>
                  </div>
                </header>
                <h2 className={styles.title}>Payment Receipt</h2>
                <div className={styles.receiptMetaGrid}>
                  <div className={styles.metaItem}>
                    <label>Receipt Number:</label>
                    <span>{receipt.receipt_number}</span>
                  </div>
                  <div className={styles.metaItem}>
                    <label>Invoice Number:</label>
                    <span>{receipt.invoice_number}</span>
                  </div>
                  <div className={styles.metaItem}>
                    <label>Client:</label>
                    <span>
                      {typeof receipt.customer === 'string' 
                        ? receipt.customer 
                        : (receipt.customer as any)?.customer_name || 'N/A'
                      }
                    </span>
                  </div>
                  <div className={styles.metaItem}>
                    <label>Branch:</label>
                    <span>
                      {typeof receipt.branch === 'string' 
                        ? receipt.branch 
                        : (receipt.branch as any)?.name || 'N/A'
                      }
                    </span>
                  </div>
                  <div className={styles.metaItem}>
                    <label>Amount:</label>
                    <span>{formatCurrency(parseFloat(receipt.amount))}</span>
                  </div>
                  <div className={styles.metaItem}>
                    <label>Payment Type:</label>
                    <span>{receipt.payment_type_name}</span>
                  </div>
                  {/* Add Account Details */}
                  <div className={styles.metaItem}>
                    <label>Account Details:</label>
                    <span>{formatAccountDetails(receipt.account_details)}</span>
                  </div>
                  <div className={styles.metaItem}>
                    <label>Issued By:</label>
                    <span>
                      {typeof receipt.issued_by === 'string' 
                        ? extractName(receipt.issued_by) 
                        : (receipt.issued_by as any)?.full_name || 'N/A'
                      }
                    </span>
                  </div>
                  <div className={styles.metaItem}>
                    <label>Issued At:</label>
                    <span>{formatDateTime(receipt.issued_at)}</span>
                  </div>
                </div>
                <div className={styles.notesSection}>
                  <h3 className={styles.notesTitle}>Notes:</h3>
                  <div className={styles.notesBox}>
                    <p>{receipt.notes || "---"}</p>
                  </div>
                </div>
                
                {/* Signature Section */}
                <div className={styles.printFooter}>
                  <div className={styles.signatures}>
                    <div className={styles.signatureBox}>
                      <div className={styles.signatureLine}></div>
                      <div className={styles.signatureTitle}>Customer Signature</div>
                    </div>
                    <div className={styles.signatureBox}>
                      <div className={styles.signatureLine}></div>
                      <div className={styles.signatureTitle}>Authorized Signature</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>,
    document.body
  );
};

export default PrintPaymentReceipt;