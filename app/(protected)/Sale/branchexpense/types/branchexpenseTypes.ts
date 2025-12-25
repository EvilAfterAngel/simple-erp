// app/Sale/shopexpense/types/shopexpenseTypes.ts


export interface PettyCashExpense {
  id: number;
  name: string;
  petty_cash_account: number;
  branch_name: string;
  notes: string | null;
  date: string;
  amount: string;
  created_by_email: string;
  pettycash_created_at: string;
  pettycash_updated_at: string;
  invoice: number | null;
}

export interface FundTransfer {
  id: number;
  date: string;
  amount: string;
  from_account: string;
  notes: string | null;
  user: string;
}

export interface PettyCashAccountWithExpenses {
  id: number;
  branch_name: string;
  balance: string;
  expenses: PettyCashExpense[];
  fund_transfers: FundTransfer[];
}

export interface PettyCashSerializerData {
  shop: number;
  balance: string;
}

export interface PettyCashExpenseSerializerData {
  name: string;
  petty_cash_id: number;
  notes: string | null;
  date: string;
  amount: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface PettyCashViewSetGetOldValues {
    branch_name: string;
    balance: string;
    created_by_email: string;
}

export interface PettyCashViewSetGetNewValues {
    branch_name: string;
    balance: string;
    created_by_email: string;
}


export interface PettyCashExpenseViewSetGetOldValues {
    petty_cash_fund: number;
    notes: string | null;
    date: string;
    amount: number;
    name: string;
}

export interface PettyCashExpenseViewSetGetNewValues {
    petty_cash_fund: number;
    notes: string | null;
    date: string;
    amount: number;
    name: string;
}