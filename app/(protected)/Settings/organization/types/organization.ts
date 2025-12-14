// erp/app/organization/types/organization.ts

// This is the main type that matches your Django API response
export interface Organization {
    id: number;
    name: string;
    address: string;
    phone: string;
    logo: string | null; // Logo can be a URL string or null
}

// This is great for the creation form
export interface OrganizationCreateData {
    name: string;
    address: string;
    phone: string;
}

// Props for the Create component
export interface CreateOrganizationProps {
    onSuccess: () => void;
}
  
// This is good for the update form/component props
export interface UpdateOrganizationProps {
    organization: Organization; // Use the corrected Organization type
    setSelectedOrganization: (organization: Organization | null) => void;
    onSuccess: () => void; 
}