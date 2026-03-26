// app\(protected)\Settings\organization\types\organization.ts

// This is the main type that matches your Django API response
export interface Organization {
  id: number;
  name: string;
  address: string;
  phone: string;
  logo: string | null; // Logo can be a URL string or null
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_at_local: string | null;
  updated_at_local: string | null;
  created_by: number | null;
  created_by_email: string | null;
  created_by_name: string | null;
  updated_by: number | null;
  updated_by_email: string | null;
  updated_by_name: string | null;
  deleted_at: string | null;
}

// For creating organizations (backend automatically handles created_by/updated_by)
export interface OrganizationCreateData {
  name: string;
  address: string;
  phone: string;
}

// For updating organizations
export interface OrganizationUpdateData {
  name?: string;
  address?: string;
  phone?: string;
  logo?: File | string | null;
}

// Organization Preference types
export interface OrganizationPreference {
  id: number;
  organization: Organization;
  is_active: boolean;
  user_email: string;
  user_name: string;
}

export interface SetActiveOrganizationData {
  organization_id: number;
}

// Props for components
export interface CreateOrganizationProps {
  onSuccess: () => void;
}

export interface UpdateOrganizationProps {
  organization: Organization;
  setSelectedOrganization: (organization: Organization | null) => void;
  onSuccess: () => void;
}
