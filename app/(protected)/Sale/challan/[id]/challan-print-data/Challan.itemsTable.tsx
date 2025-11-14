import React from "react";
import styles from "./Challan.itemsTable.module.css";
import { ChallanPrintData } from "../../actions/challanActions";

interface ChallanItemsTableProps {
  items: ChallanPrintData["items"];
}

const ChallanItemsTable: React.FC<ChallanItemsTableProps> = ({ items }) => {
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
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
      <tfoot>
        <tr className={styles.totalRow}>
          <td colSpan={3} className={styles.textRight}>
            <strong>Total Quantity</strong>
          </td>
          <td className={styles.textRight}>
            <strong>{totalQuantity.toFixed(1)}</strong>
          </td>
        </tr>
      </tfoot>
    </table>
  );
};

export default ChallanItemsTable;