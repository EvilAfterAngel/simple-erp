// app/types/DashboardTypes.ts

// ... (keep existing types)

export interface AccountBalanceData {
  centralCash: number;
  bankAccounts: number;
  mfsAccounts: number;
  branchCash: number;
  total: number;
}

export interface RecentTransfer {
  id: number;
  date: string;
  amount: string;
  from_account: string;
  to_account: string;
  branch: string;
}

export interface CashInHandData {
  branch: string;
  opening_balance: number;
  received_amount: number;
  deposit_amount: number;
  closing_balance: number;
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