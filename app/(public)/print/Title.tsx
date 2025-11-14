// app/(public)/print/DocumentTitle.tsx
import React from 'react';
import styles from './DocumentTitle.module.css';

interface DocumentTitleProps {
  title: string;
}

const DocumentTitle: React.FC<DocumentTitleProps> = ({ title }) => {
  return (
    <div className={styles.titleContainer}>
      <h2 className={styles.title}>{title}</h2>
    </div>
  );
};

export default DocumentTitle;
