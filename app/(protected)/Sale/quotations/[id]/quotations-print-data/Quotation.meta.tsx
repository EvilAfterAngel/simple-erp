// src/app/(protected)/Sale/quotations/components/QuotationMeta.tsx

import React from "react";
import styles from "./QuotationMeta.module.css";
import { formatDateOnly } from "@/lib/utils/utils";
import { Quotation } from "../../types/quotationType";


interface QuotationMetaProps {
  customer: Quotation["customer"];
  quotation: Quotation;
}

const QuotationMeta: React.FC<QuotationMetaProps> = ({ customer, quotation }) => {
  return (
    <div className={styles.invoiceMetaGrid}> {/* Using invoiceMetaGrid class for consistent styling */}
      {/* Customer Details Section */}
      <div className={styles.customerdetailSection}>
        <div className={styles.customerdetailItem}>
          <label>Cust. Name</label>
          <span>: {customer.customer_name}</span>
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

      {/* Quotation Details Section */}
      <div className={styles.invoicedetailSection}> {/* Using invoicedetailSection class for consistent styling */}
        <div className={styles.invoicedetailItem}>
          <label>Quotation no:</label> {/* Changed label */}
          <span>{quotation.quotation_number}</span>
        </div>
        <div className={styles.invoicedetailItem}>
          <label>Issued Date:</label> {/* More specific label */}
          <span>{formatDateOnly(quotation.date_issued)}</span>
        </div>
        <div className={styles.invoicedetailItem}>
          <label>Valid Until:</label> {/* Added valid until date */}
          <span>{formatDateOnly(quotation.valid_until)}</span>
        </div>
        <div className={styles.invoicedetailItem}>
          <label>Sold By:</label>
          {/* Assuming created_by is an object with full_name, similar to Invoice */}
          {/* If created_by is just an ID, you'll need to fetch user details or adjust */}
          <span>{quotation.created_by_email || 'N/A'}</span> {/* Using email as a fallback if full_name isn't available */}
        </div>
        <div className={styles.invoicedetailItem}>
          <label>Branch:</label>
          <span>{quotation.branch.name}</span>
        </div>
      </div>
    </div>
  );
};

export default QuotationMeta;