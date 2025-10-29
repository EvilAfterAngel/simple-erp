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
  // Extract and simplify payment methods for print
  const getPaymentMethods = () => {
    if (invoice.items && invoice.items.length > 0) {
      const paymentMethods = invoice.items[0]?.payment_methods;
      if (paymentMethods && typeof paymentMethods === 'object') {
        return Object.entries(paymentMethods)
          .filter(([_, amount]) => parseFloat(amount as string) > 0)
          .map(([method, amount]) => ({
            method: simplifyPaymentMethod(method),
            amount: parseFloat(amount as string),
            originalMethod: method // Keep original for internal use if needed
          }));
      }
    }
    return [];
  };

  // Simplify payment method names for print display
  const simplifyPaymentMethod = (method: string): string => {
    const methodLower = method.toLowerCase();
    
    if (methodLower.includes('cash') || methodLower.includes('drawer')) {
      return 'Cash';
    }
    if (methodLower.includes('city bank')) {
      return 'CBL';
    }
    if (methodLower.includes('card')) {
      return 'Card';
    }
    if (methodLower.includes('mobile') || methodLower.includes('bkash') || methodLower.includes('nagad')) {
      return 'Mobile Banking';
    }
    if (methodLower.includes('bank')) {
      return 'Bank Transfer';
    }
    
    // Return the original method if no patterns match
    return method;
  };

  const paymentMethods = getPaymentMethods();
  const totalPaid = paymentMethods.reduce((sum, pm) => sum + pm.amount, 0);
  
  // Format payment methods for display
  const formatPaymentMethods = () => {
    if (paymentMethods.length === 0) return "N/A";
    
    return paymentMethods.map(pm => 
      `${pm.method}: ${formatCurrency(pm.amount)}`
    ).join(", ");
  };

  // Get simplified pay type names
  const getSimplifiedPayType = () => {
    if (paymentMethods.length === 0) return "N/A";
    
    const simplifiedMethods = paymentMethods.map(pm => pm.method);
    return Array.from(new Set(simplifiedMethods)).join(" + ");
  };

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
          <span>{formatCurrency(totalPaid)}</span>
        </div>
        <div className={styles.paymentRow}>
          <strong>Pay Type</strong>
          <span>
            {getSimplifiedPayType()}: {formatCurrency(totalPaid)}
          </span>
        </div>
        <div>
          <strong>Payment Method :</strong> {formatPaymentMethods()}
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