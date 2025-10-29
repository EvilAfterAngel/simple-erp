import React from "react";
import styles from "./Invoice.itemsTable.module.css";
import { InvoicePrintData } from "../actions/invoiceactions";
import { formatCurrency } from "@/lib/utils/utils";

interface InvoiceItemsTableProps {
  items: InvoicePrintData["items"];
  financials: InvoicePrintData["financials"];
}

const InvoiceItemsTable: React.FC<InvoiceItemsTableProps> = ({ items, financials }) => {
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <table className={styles.itemsTable}>
      <thead>
        <tr>
          <th>SL#</th>
          <th>Item Details</th>
          <th className={styles.textRight}>Total Quantity</th>
          <th className={styles.textRight}>Unit Price</th>
          <th className={styles.textRight}>Total Price</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item, index) => (
          <tr key={item.id}>
            <td>{index + 1}</td>
            <td>{item.product.product_name}</td>
            <td className={styles.textRight}>{item.quantity.toFixed(1)}</td>
            <td className={styles.textRight}>
              {formatCurrency(parseFloat(item.unit_cost))}
            </td>
            <td className={styles.textRight}>
              {formatCurrency(parseFloat(item.total_price))}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className={styles.totalRow}>
          <td colSpan={2} className={styles.textRight}>
            <strong>Total</strong>
          </td>
          <td className={styles.textRight}>
            <strong>{totalQuantity.toFixed(1)}</strong>
          </td>
          <td className={styles.textRight}>
            <strong>Amount(TK)</strong>
          </td>
          <td className={styles.textRight}>
            <strong>{formatCurrency(financials.grandTotal)}</strong>
          </td>
        </tr>
      </tfoot>
    </table>
  );
};

export default InvoiceItemsTable;