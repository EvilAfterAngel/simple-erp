// src/components/invoice/invoice-print-data/Invoice.summary.tsx (Updated)
import React from "react";
import styles from "./Invoice.summary.module.css";
import { InvoicePrintData } from "../actions/invoiceactions";
import { formatCurrency } from "@/lib/utils/utils";

interface InvoiceSummaryProps {
  invoice: InvoicePrintData["invoice"];
  financials: InvoicePrintData["financials"];
}

const InvoiceSummary: React.FC<InvoiceSummaryProps> = ({ invoice, financials }) => {
  return (
    <div className={styles.summaryGrid}>
      {/* Row 1 */}
      <div className={styles.inWords}>
        <strong>In Words :</strong> {financials.amountInWords}
      </div>
      <div className={styles.summaryItem}>
        <label>Grand Total(TK)</label>
        <span>{formatCurrency(financials.grandTotal)}</span>
      </div>

      {/* Row 2 */}
      <div className={styles.paymentDetails}>
        <div className={styles.paymentRow}>
            <strong>Received Amount (this invoice)</strong>
            <span>{formatCurrency(parseFloat(invoice.paid_amount))}</span>
        </div>
         <div className={styles.paymentRow}>
            <strong>Pay Type</strong>
            <span>{financials.payType}: {formatCurrency(parseFloat(invoice.paid_amount))}</span>
        </div>
        <div>
            <strong>Payment Method :</strong> {financials.paymentMethod}
        </div>
      </div>
      <div className={styles.summaryItem}>
        <label>Previous Dues</label>
        <span>{formatCurrency(financials.previousDues)}</span>
      </div>

      {/* Row 3 */}
      <div className={styles.emptyCell}></div>
      <div className={styles.summaryItem}>
        <label>Today's Due</label>
        <span>{formatCurrency(financials.todaysDue)}</span>
      </div>
      
      {/* Row 4 */}
      <div className={styles.emptyCell}></div>
      <div className={`${styles.summaryItem} ${styles.highlightRow}`}>
        <label>Total Paidable/Returnable</label>
        <span>{formatCurrency(financials.totalPayable)}</span>
      </div>
    </div>
  );
};

export default InvoiceSummary;