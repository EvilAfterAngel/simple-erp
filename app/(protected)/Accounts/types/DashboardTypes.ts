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
  first_name: string;
  last_name: string;
  department?: {
    department_name: string;
  };
  groups?: Array<{
    name: string;
  }>;
}