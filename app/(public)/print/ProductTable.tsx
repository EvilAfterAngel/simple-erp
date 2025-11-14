// app/(public)/print/Table.tsx
import React from 'react';
import styles from './Table.module.css';

export interface Column<T> {
  header: string;
  accessor: keyof T;
  className?: string;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  footer?: React.ReactNode;
}

const Table = <T extends {}>({ columns, data, footer }: TableProps<T>) => {
  return (
    <table className={styles.printTable}>
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={String(col.accessor)} className={col.className}>
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {columns.map((col) => (
              <td key={String(col.accessor)} className={col.className}>
                {String(row[col.accessor])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {footer && (
        <tfoot>
          {footer}
        </tfoot>
      )}
    </table>
  );
};

export default Table;
