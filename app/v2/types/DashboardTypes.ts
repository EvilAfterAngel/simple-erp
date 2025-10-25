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

// --- MODIFICATION START ---
// Define the structure for a user's group
export interface UserGroup {
  id: number;
  name: string;
}

// Define the structure for the current user's data
export interface UserData {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  groups: UserGroup[];
  // You can add other fields from the JSON as needed
}
// --- MODIFICATION END ---