// Organization type used for creation
export interface OrganizationCreateData {
    name: string;
    address: string;
    phone: string;
  }
  
  // Type for the props of CreateOrganization component
  export interface CreateOrganizationProps {
    onSuccess: () => void; // A callback function to be called on success
  }
// Organization type used for updating (includes the ID and optional logo)
export interface OrganizationUpdateData {
    id: number;
    name: string;
    address: string;
    phone: string;
    logo?: string; // Optional logo file path or URL
  }
  
  // Type for the props of UpdateOrganization component
  export interface UpdateOrganizationProps {
    organization: OrganizationUpdateData; // Organization data to be updated
    setSelectedOrganization: (organization: OrganizationUpdateData | null) => void; // Function to set selected organization (used for clearing selection)
    onSuccess: () => void; // Callback function to be called on success
  }
// Organization type definition
export interface Organization {
    organization: string;
    id: number;
    name: string;
    address: string;
    phone: string;
    logo?: string;
    createdAt: string;
    updatedAt: string;
  }
      