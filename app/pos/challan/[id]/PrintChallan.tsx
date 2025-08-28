"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintChallan.module.css";
import { Button } from "@/components/ui/button";
import { Printer, X, PhoneCall, MapPinCheck, Building2 } from "lucide-react";
import { API_BASE_URL } from "@/config/defaults";

// --- IMPORT THE NEW SERVER ACTION AND ITS TYPE ---
import { prepareChallanPrintData, ChallanPrintData } from "../actions/challanActions";

// Utility to format date strings (can be moved to a utils file)
const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch (error) {
    return dateString; // Return original string if parsing fails
  }
};

// --- React Component ---

interface PrintChallanProps {
  params: { challanId: string };
  onClose: () => void;
}

const PrintChallan: React.FC<PrintChallanProps> = ({ params, onClose }) => {
  const { challanId } = params;
  const [data, setData] = useState<ChallanPrintData | null>(null);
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
        // --- USE THE SERVER ACTION INSTEAD OF DIRECT FETCH ---
        const response = await prepareChallanPrintData(parseInt(challanId));
        setData(response);
      } catch (err: any) {
        console.error("Error fetching challan data:", err);
        setError(
          err.message || "Failed to fetch challan data. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };
    
    if (challanId) {
        fetchData();
    }

    return () => {
      document.body.classList.remove("print-preview-active");
      document.body.style.overflow = "";
    };
  }, [challanId]);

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
        <h2 className="text-xl font-semibold">Print Preview</h2>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={onClose}>
            <X className="mr-2 h-4 w-4" /> Close
          </Button>
          <Button onClick={handlePrint} disabled={loading || !!error || !data}>
            <Printer className="mr-2 h-4 w-4" /> Print
          </Button>
        </div>
      </header>

      {/* --- A4 Page for both Screen and Print --- */}
      <div className={styles.a4Page}>
        {loading && <p className="text-center">Loading Challan Data...</p>}
        {error && <p className="text-center text-red-600">Error: {error}</p>}

        {data && (
          <div className={styles.invoiceWrapper}>
            {(() => {
              const { company, invoice, challan, items } = data;
              // Use API_BASE_URL to construct the full logo URL if the path is relative
              const logoUrl = company.logo
                ? company.logo.startsWith('http') ? company.logo : `${API_BASE_URL}${company.logo}`
                : null;

              return (
                <>
                  <div className={styles.mainContent}>
                    {/* Header */}
                    <header className={styles.header}>
                      {logoUrl && (
                        <div className={styles.logoContainer}>
                          <img
                            src={logoUrl}
                            alt={`${company.name} Logo`}
                            className={styles.companyLogo}
                          />
                        </div>
                      )}
                      <div className={styles.companyDetails}>
                        <div className={styles.companyNameGroup}>
                          <Building2 size={20} className={styles.icon} />
                          <div>
                            <h1 className={styles.companyNameText}>
                              {company.name}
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
                            <span>{invoice.branch.address}</span>
                          </p>
                        </div>
                      </div>
                    </header>

                    {/* Title */}
                    <h2 className={styles.title}>DELIVERY CHALLAN</h2>

                    {/* --- Bill to & Details Grid --- */}
                    <div className={styles.invoiceMetaGrid}>
                      <div className={styles.customerdetailSection}>
                        <div className={styles.customerdetailItem}>
                          <label>Client Name:</label>
                          <span>{invoice.customer.customer_name}</span>
                        </div>
                        <div className={styles.customerdetailItem}>
                          <label>Phone No:</label>
                          <span>{invoice.customer.phone_number1}</span>
                        </div>
                        <div className={styles.customerdetailItem}>
                          <label>Address:</label>
                          <span>{invoice.customer.address}</span>
                        </div>
                      </div>

                      <div className={styles.invoicedetailSection}>
                        <div className={styles.invoicedetailItem}>
                          <label>Challan No:</label>
                          <span>CH-{challan.id}</span>
                        </div>
                        <div className={styles.invoicedetailItem}>
                          <label>Invoice No:</label>
                          <span>{invoice.invoice_number}</span>
                        </div>
                        <div className={styles.invoicedetailItem}>
                          <label>Delivery Date:</label>
                          <span>{formatDate(challan.delivery_date)}</span>
                        </div>
                        <div className={styles.invoicedetailItem}>
                          <label>Prepared By:</label>
                          <span>{invoice.created_by.full_name}</span>
                        </div>
                      </div>
                    </div>

                    {/* Items Table */}
                    <table className={styles.itemsTable}>
                      <thead>
                        <tr>
                          <th>SL#</th>
                          <th>SKU</th>
                          <th>Item Details</th>
                          <th className={styles.textRight}>Quantity</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, index) => (
                          <tr key={item.id}>
                            <td>{index + 1}</td>
                            <td>{item.product_sku}</td>
                            <td>{item.product_name}</td>
                            <td className={styles.textRight}>
                              {item.quantity}
                            </td>
                            <td>{item.status_display}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                     {/* Terms & Conditions Section */}
                     <div className={styles.commentsSection}>
                      <h3 className={styles.commentsTitle}>Terms & Conditions:</h3>
                      <div className={styles.commentsBox}>
                        <p>
                          Please check all items upon delivery. Goods received in good condition are not returnable. Any discrepancies must be reported within 24 hours.
                          {invoice.description && <><br/><br/><strong>Notes:</strong> {invoice.description}</>}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Print Footer with Signatures */}
                  <div className={styles.printFooter}>
                    <div className={styles.signatures}>
                      <div className={styles.signatureBox}>
                        <div className={styles.signatureLine}></div>
                        <div className={styles.signatureTitle}>
                          Support Consultant Signature
                        </div>
                      </div>
                      <div className={styles.signatureBox}>
                        <div className={styles.signatureLine}></div>
                        <div className={styles.signatureTitle}>
                          Authorized Signature
                        </div>
                      </div>
                      <div className={styles.signatureBox}>
                        <div className={styles.signatureLine}></div>
                        <div className={styles.signatureTitle}>
                          Client Signature
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PrintChallan;