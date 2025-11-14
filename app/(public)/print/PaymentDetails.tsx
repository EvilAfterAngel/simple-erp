// app/(public)/print/SummaryTable.tsx
import React from 'react';
import styles from './SummaryTable.module.css';

export interface SummaryItem {
  label: string;
  value: string | number;
  isHighlighted?: boolean;
}

interface SummaryTableProps {
  items: SummaryItem[];
}

const SummaryTable: React.FC<SummaryTableProps> = ({ items }) => {
  return (
    <div className={styles.summaryContainer}>
      <table className={styles.summaryTable}>
        <tbody>
          {items.map((item, index) => (
            <tr key={index} className={item.isHighlighted ? styles.highlightRow : ''}>
              <td className={styles.labelCell}>{item.label}</td>
              <td className={styles.valueCell}>{item.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SummaryTable;
