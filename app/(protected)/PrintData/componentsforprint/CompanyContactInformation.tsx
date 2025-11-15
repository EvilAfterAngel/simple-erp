// app/(protected)/PrintData/componentsforprint/CompanyContactInformation.tsx

import { View, Text, StyleSheet } from '@react-pdf/renderer';
// Import OrganizationDetails from the appropriate actions/types file
import { OrganizationDetails } from '@/app/(protected)/PrintData/types'; // Assuming this path for OrganizationDetails

interface CompanyContactInformationProps {
  organization: OrganizationDetails;
}

export const CompanyContactInformation: React.FC<CompanyContactInformationProps> = ({ organization }) => {
  if (!organization) {
    return (
      <View style={styles.companyDetails}>
        <Text style={styles.errorMessage}>Company info N/A</Text>
      </View>
    );
  }

  return (
    <View style={styles.companyDetails}>
      <Text style={styles.companyName}>{organization.name}</Text>
      <Text style={styles.companyAddress}>{organization.address}</Text>
      <Text style={styles.companyAddress}>Phone: {organization.phone_number}</Text> {/* Ensure phone_number is correct field */}
    </View>
  );
};

const styles = StyleSheet.create({
  companyDetails: {
    width: '48%', // Occupy roughly half the row
    textAlign: 'right', // Align text to the right for the top-right block
  },
  companyName: {
    fontSize: 12, // Smaller than the logo, as in the image
    fontWeight: 'bold',
    marginBottom: 2,
  },
  companyAddress: {
    fontSize: 10,
    marginBottom: 2,
  },
  companyPhone: {
    fontSize: 10,
  },
  errorMessage: {
    fontSize: 10,
    color: '#999',
  }
});

// IMPORTANT: Do NOT `export default CompanyInformation;` here.
// Use named export: `export const CompanyContactInformation;`
// You have `import { CompanyContactInformation } from './printdata/CompanyInformation';` in ReceiptDocument.
// This means you need `export const CompanyContactInformation` from this file.