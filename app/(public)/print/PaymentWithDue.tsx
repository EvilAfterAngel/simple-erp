// app/(public)/print/InvoiceSummary.tsx (Corrected)
import React from 'react';
import styles from './InvoiceSummary.module.css';
import { SummaryItem } from './SummaryTable'; // Re-using the same type

interface PaymentDetail {
  label: string;
  value: string | number;
}

interface InvoiceSummaryProps {
  paymentDetails: PaymentDetail[];
  financialSummary: SummaryItem[];
  inWords: string;
}

const InvoiceSummary: React.FC<InvoiceSummaryProps> = ({ paymentDetails, financialSummary, inWords }) => {
  return (
    <footer className={styles.summaryGrid}>
      {/* Column 1 Content */}
      <div className={styles.inWords}>
        <strong>In Words:</strong> {inWords}
      </div>
      <div className={styles.paymentDetails}>
        {paymentDetails.map((item, index) => (
          <div key={index} className={styles.detailItem}>
            <label>{item.label}</label>
            <span>: {item.value}</span>
          </div>
        ))}
      </div>

      {/* Column 2 Content */}
      {financialSummary.map((item, index) => (
        <div key={index} className={`${styles.summaryItem} ${item.isHighlighted ? styles.highlightRow : ''}`}>
          <label>{item.label}</label>
          <span>{item.value}</span>
        </div>
      ))}
    </footer>
  );
};

export default InvoiceSummary;
