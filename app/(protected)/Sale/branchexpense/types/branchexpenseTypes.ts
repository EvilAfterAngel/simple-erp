// app/Sale/shopexpense/types/shopexpenseTypes.ts


export interface PettyCashExpense {
  id: number;
  name: string;
  petty_cash_account_id: number;
  branch_name: string;
  fund_balance: string;
  notes: string | null;
  date: string;
  amount: string;
  created_by_email: string;
  pettycash_created_at: string;
  pettycash_updated_at: string;
}

export interface PettyCashAccountWithExpenses {
  id: number;
  branch_name: string;
  balance: string;
  expenses: PettyCashExpense[];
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