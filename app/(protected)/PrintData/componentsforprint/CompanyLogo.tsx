// app/(protected)/PrintData/componentsforprint/CompanyLogo.tsx
import React from 'react';
import { Image, Text, View, StyleSheet } from '@react-pdf/renderer';

interface CompanyLogoProps {
  companyName?: string | null;
  logoUrl?: string | null;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    marginBottom: 5,
  },
  logo: {
    width: 160,
    height: 100,
    objectFit: 'contain',
    marginBottom: 5,
  },
  companyName: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#333',
  },
});

export const CompanyLogo: React.FC<CompanyLogoProps> = ({ companyName, logoUrl }) => {
  // If neither logo nor company name is provided, don't render anything
  if (!logoUrl && !companyName) {
    return null;
  }

  return (
    <View style={styles.container}>
      {logoUrl && (
        <Image src={logoUrl} style={styles.logo} />
      )}
      {companyName && (
        <Text style={styles.companyName}>{companyName}</Text>
      )}
    </View>
  );
};