// types/DashboardTypes.ts

export interface MonthlySalesData {
  month: string;
  total_sales: number;
}

export interface DashboardSummary {
  total_revenue: number;
  total_sales_count: number;
  average_sale_value: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  monthly_breakdown: MonthlySalesData[];
}

export interface QuotationStatusData {
  month: string;
  total_created: number;
  total_successful: number;
  total_unsuccessful: number;
}

export interface UserGroup {
  id: number;
  name: string;
}

export interface UserData {
  id: number;
  email: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean; // Add this line
  first_name: string;
  last_name: string;
  date_joined: string;
  last_login: string;
  department: {
    id: number;
    department_name: string;
  } | null;
  groups: Array<{
    id: number;
    name: string;
  }>;
  // Add any other user properties your backend returns
}
