// app/(public)/print/CompanyInfo.tsx
import React from 'react';
import styles from './CompanyInfo.module.css';
import { getActiveOrganization } from '@/app/Settings/organization/actions/organization';

const CompanyInfo = async () => {
  const org = await getActiveOrganization();

  return (
    <div className={styles.companyDetails}>
      <h1 className={styles.companyName}>{org.name}</h1>
      <p className={styles.companyAddress}>{org.address}</p>
      <p className={styles.companyAddress}>Phone: {org.phone}</p>
    </div>
  );
};

export default CompanyInfo;
