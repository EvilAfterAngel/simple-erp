"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintInvoice.module.css";
import { Button } from "@/components/ui/button";
import { Printer, X, PhoneCall, MapPinCheck, Building2 } from "lucide-react";
import {
  prepareInvoicePrintData,
  InvoicePrintData,
} from "./actions/invoiceactions";
import { API_BASE_URL } from "@/config/defaults";
import { formatCurrency, formatDate } from "@/lib/utils/utils";

interface PrintInvoiceProps {
  params: { invoiceId: string };
  onClose: () => void;
}

const PrintInvoice: React.FC<PrintInvoiceProps> = ({ params, onClose }) => {
  const { invoiceId } = params;
  const [data, setData] = useState<InvoicePrintData | null>(null);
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
        const response = await prepareInvoicePrintData(parseInt(invoiceId));
        setData(response);
      } catch (err: any) {
        console.error("Error fetching invoice data:", err);
        setError(
          err.message || "Failed to fetch invoice data. Please try again."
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
  }, [invoiceId]);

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
        {loading && <p className="text-center">Loading Invoice Data...</p>}
        {error && <p className="text-center text-red-600">Error: {error}</p>}

        {data && (
          <div className={styles.invoiceWrapper}>
            {(() => {
              const { company, invoice, items, customer, financials } = data;
              const logoUrl = company.logo
                ? `${API_BASE_URL}${company.logo}`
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
                      {/* Company Details */}
                      <div className={styles.companyDetails}>
                        {/* Company Name and Slogan */}
                        <div className={styles.companyNameGroup}>
                          <Building2 size={20} className={styles.icon} />
                          <div>
                            <h1 className={styles.companyNameText}>
                              {company.name}
                            </h1>
                          </div>
                        </div>

                        {/* Phone Number */}
                        <div className={styles.companyDetailGroup}>
                          <PhoneCall size={16} className={styles.icon} />
                          <p className={styles.companyDetailText}>
                            <span>{invoice.branch.phone_number}</span>
                          </p>
                        </div>

                        {/* Address */}
                        <div className={styles.companyDetailGroup}>
                          <MapPinCheck size={16} className={styles.icon} />
                          <p className={styles.companyDetailText}>
                            <span>{invoice.branch.name}</span>
                          </p>
                        </div>
                      </div>
                    </header>

                    {/* Title */}
                    <h2 className={styles.title}>INVOICE</h2>

                    {/* --- bill to: Details Grid --- */}
                    <div className={styles.invoiceMetaGrid}>
                      <div className={styles.customerdetailSection}>
                        <div className={styles.customerdetailItem}>
                          <label>Client Name:</label>
                          <span>{customer.customer_name}</span>
                        </div>
                        <div className={styles.customerdetailItem}>
                          <label>Phone No:</label>
                          <span>{customer.phone_number1}</span>
                        </div>
                        <div className={styles.customerdetailItem}>
                          <label>Address:</label>
                          <span>{customer.address}</span>
                        </div>
                      </div>

                      {/* Invoice Details Section */}
                      <div className={styles.invoicedetailSection}>
                        <div className={styles.invoicedetailItem}>
                          <label>Invoice no:</label>
                          <span>{invoice.invoice_number}</span>
                        </div>
                        <div className={styles.invoicedetailItem}>
                          <label>Date:</label>
                          <span>{formatDate(invoice.invoice_date)}</span>
                        </div>
                        <div className={styles.invoicedetailItem}>
                          <label>Sold By:</label>
                          <span>{invoice.created_by.full_name}</span>
                        </div>
                        <div className={styles.invoicedetailItem}>
                          <label>Branch:</label>
                          <span>{invoice.branch.name}</span>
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
                          <th className={styles.textRight}>Unit Price</th>
                          <th className={styles.textRight}>Quantity</th>
                          <th className={styles.textRight}>Total Price</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, index) => (
                          <tr key={item.id}>
                            <td>{index + 1}</td>
                            <td>{item.product.product_sku}</td>
                            <td>{item.product.product_name}</td>
                            <td className={styles.textRight}>
                              {formatCurrency(parseFloat(item.unit_cost))}
                            </td>
                            <td className={styles.textRight}>
                              {item.quantity}
                            </td>
                            <td className={styles.textRight}>
                              {formatCurrency(parseFloat(item.total_price))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className={styles.totalRow}>
                          <td colSpan={5} className={styles.textRight}>
                            Total
                          </td>
                          <td className={styles.textRight}>
                            {formatCurrency(financials.grandTotal)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>

                    {/* Footer Grid */}
                    <div className={styles.footerGrid}>
                      <div className={styles.leftFooter}>
                        <div className={styles.inWords}>
                          <strong>In Words:</strong> {financials.amountInWords}
                        </div>

                        <div className={styles.paymentDetailsGrid}>
                          <div className={styles.paymentDetailItem}>
                            <strong>Received Amount (this invoice)</strong>
                            <br />
                            {formatCurrency(parseFloat(invoice.paid_amount))}
                          </div>
                          <div className={styles.paymentDetailItem}>
                            <strong>Pay Type</strong>
                            <br />
                            {financials.payType}
                          </div>
                          <div className={styles.paymentDetailItem}>
                            <strong>Payment Method:</strong>{" "}
                            {financials.paymentMethod}
                          </div>
                          <div className={styles.paymentDetailItem}>
                            <strong>Delivery Status:</strong>{" "}
                            {(invoice.status)}
                          </div>
                        </div>
                      </div>

                      <div className={styles.totals}>
                        <div className={styles.summaryRow}>
                          <span>Grand Total</span>
                          <span>{formatCurrency(financials.grandTotal)}</span>
                        </div>
                        <div className={styles.summaryRow}>
                          <span>Previous Dues</span>
                          <span>{formatCurrency(financials.previousDues)}</span>
                        </div>
                        <div className={styles.summaryRow}>
                          <span>Today's Due</span>
                          <span>{formatCurrency(financials.todaysDue)}</span>
                        </div>
                        <div
                          className={`${styles.summaryRow} ${styles.highlightRow}`}
                        >
                          <span>Total Payable/Returnable</span>
                          <span>{formatCurrency(financials.totalPayable)}</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Comments Section */}
                    <div className={styles.commentsSection}>
                      <h3 className={styles.commentsTitle}>Comments:</h3>
                      <div className={styles.commentsBox}>
                        <p>{invoice.description || "---"}</p>
                      </div>
                    </div>
                  </div>

                  {/* Print Footer with Signatures */}
                  <div className={styles.printFooter}>
                    <div className={styles.signatures}>
                      <div className={styles.signatureBox}>
                        <div className={styles.signatureLine}></div>
                        <div className={styles.signatureTitle}>
                          Sales Consultant Signature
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

export default PrintInvoice;