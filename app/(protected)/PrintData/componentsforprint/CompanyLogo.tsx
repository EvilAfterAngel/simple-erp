import React from 'react';
import { Image, Text, View, StyleSheet } from '@react-pdf/renderer';


// Import the type from its actual location
import { LogoData as TLogoData } from '@/app/(protected)/PrintData/types';

interface CompanyLogoProps {
  logoData: TLogoData | null;
  showPaymentReceipt?: boolean; // Added optional prop to control payment receipt display
  paymentReceiptText?: string; // Added prop for customizable payment receipt text
}

const styles = StyleSheet.create({
  logoContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    marginBottom: 5, // Slightly reduced margin to make things more compact
  },
  logoImage: {
    width: 160, // Reduced logo width
    height: 100, // Reduced logo height
    objectFit: 'contain',
    marginBottom: 5, // Reduced margin below logo
  },
  companyNameText: {
    fontSize: 10, // Reduced font size for company name
    fontWeight: 'bold',
    color: '#333',
  },
  logoPlaceholder: {
    fontSize: 12, // Reduced font size for placeholder text
    fontWeight: 'bold',
    color: '#666',
  },
  noLogoOrCompanyInfo: {
    fontSize: 9, // Reduced font size for default text
    color: '#999',
  },
  paymentReceiptContainer: {
    marginTop: 5, // Added margin to separate from logo/name
    borderBottom: '1 solid #000', // Underline for the payment receipt
    paddingBottom: 2, // Little space between text and underline
    alignSelf: 'flex-start', // Align underline to content width
  },
  paymentReceiptText: {
    fontSize: 10, // Reduced font size for "PAYMENT RECEIPT"
    fontWeight: 'bold',
    color: '#000',
  },
});

export const CompanyLogo: React.FC<CompanyLogoProps> = ({ logoData, showPaymentReceipt = false, paymentReceiptText = "PAYMENT RECEIPT" }) => {
  const renderLogoOrName = () => {
    if (!logoData) {
      return <Text style={styles.noLogoOrCompanyInfo}>Company Logo/Name N/A</Text>;
    }

    const { logoUrl, companyName } = logoData;

    if (logoUrl) {
      return (
        <Image src={logoUrl} style={styles.logoImage} />
      );
    } else if (companyName) {
      return (
        <Text style={styles.logoPlaceholder}>{companyName}</Text>
      );
    } else {
      return <Text style={styles.noLogoOrCompanyInfo}>Company Logo Placeholder</Text>;
    }
  };

  return (
    <View style={styles.logoContainer}>
      {renderLogoOrName()}
      {showPaymentReceipt && (
        <View style={styles.paymentReceiptContainer}>
          <Text style={styles.paymentReceiptText}>{paymentReceiptText}</Text>
        </View>
      )}
    </View>
  );
};