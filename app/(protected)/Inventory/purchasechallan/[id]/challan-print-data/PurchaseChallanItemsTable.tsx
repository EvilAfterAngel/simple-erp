import React from "react";
import styles from "./PurchaseChallanItemsTable.module.css";
import { GoodsReceiptItem } from "../../../grn/types/GRNTypes";

interface PurchaseChallanItemsTableProps {
  items: GoodsReceiptItem[];
  notes?: string; // For comments section
}

const PurchaseChallanItemsTable: React.FC<PurchaseChallanItemsTableProps> = ({ items, notes }) => {
  return (
    <section className={styles.itemsSection}>
      <h3 className={styles.itemsSectionTitle}>Challan Items</h3>
      <table className={styles.itemsTable}>
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th className={styles.qtyCol}>Ordered Qty</th>
            <th className={styles.qtyCol}>Received Qty</th>
            <th className={styles.qtyCol}>Damaged Qty</th>
          </tr>
        </thead>
        <tbody>
          {items?.length > 0 ? (
            items.map((item: GoodsReceiptItem) => (
              <tr key={item.id}>
                <td>{item.product_name || "N/A"}</td>
                <td>{item.product_sku || "N/A"}</td>
                <td className={styles.qtyCol}>{item.ordered_quantity ?? 0}</td>
                <td className={styles.qtyCol}>{item.quantity_received ?? 0}</td>
                <td className={styles.qtyCol}>{item.quantity_damaged ?? 0}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5} className="text-center">No items found for this challan.</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Comments Section */}
      <div className={styles.commentsSection}>
        <h3 className={styles.commentsTitle}>Comments:</h3>
        <div className={styles.commentsBox}>
          <p>{notes || "N/A"}</p>
        </div>
      </div>
    </section>
  );
};

export default PurchaseChallanItemsTable;