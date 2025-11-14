// src/components/invoice/invoice-print-data/Invoice.meta.tsx

import React from "react";
import styles from "./Invoice.meta.module.css";
import { InvoicePrintData } from "../actions/invoiceactions";

interface InvoiceMetaProps {
  customer: InvoicePrintData["customer"];
  invoice: InvoicePrintData["invoice"];
}

const formatInvoiceDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return dateString;
    }
  };


const InvoiceMeta: React.FC<InvoiceMetaProps> = ({ customer, invoice }) => {
  return (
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
      <div className={styles.invoicedetailSection}>
        <div className={styles.invoicedetailItem}>
          <label>Invoice no:</label>
          <span>{invoice.invoice_number}</span>
        </div>
        <div className={styles.invoicedetailItem}>
          <label>Date:</label>
          <span>{formatInvoiceDate(invoice.invoice_date)}</span>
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
  );
};

export default InvoiceMeta;