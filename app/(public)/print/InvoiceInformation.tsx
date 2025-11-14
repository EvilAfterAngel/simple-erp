import React from 'react';
import styles from './InvoiceInformation.module.css';

const InvoiceInformation = () => {
  return (
    <div className={styles.invoiceInfo}>
      <p>Invoice #:</p>
      <p>Date:</p>
      <p>Due Date:</p>
    </div>
  );
};

export default InvoiceInformation;
