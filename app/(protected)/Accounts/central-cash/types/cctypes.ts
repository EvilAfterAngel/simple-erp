//app/Accounts/central-cash/types/cctypes.ts


/**
 * Represents the organization's central safe or main cash holding area.
 */
export interface CentralCash {
  id: number;
  name: string;
  location: string;
  balance: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Represents a deposit record into the Central Cash.
 */
export interface CentralCashDeposit {
  id: number;
  central_cash_name: string;
  user_email: string;
  date: string;
  amount: string;
  notes?: string | null;
}

/**
 * Represents a withdrawal record from the Central Cash.
 */
export interface CentralCashWithdrawal {
  id: number;
  central_cash_name: string;
  user_email: string;
  date: string;
  amount: string;
  notes?: string | null;
}

// --- Payload Types for Create/Update ---

export interface CreateCentralCashPayload {
  name: string;
  location: string;
  balance?: string; // Optional for creation, will default to 0
}

export type UpdateCentralCashPayload = Partial<CreateCentralCashPayload>;

export interface CreateCentralCashDepositPayload {
  central_cash: number;
  amount: number | string;
  notes?: string | null;
}

export type UpdateCentralCashDepositPayload = Partial<CreateCentralCashDepositPayload>;

export interface CreateCentralCashWithdrawalPayload {
  central_cash: number;
  amount: number | string;
  notes?: string | null;
}

export type UpdateCentralCashWithdrawalPayload = Partial<CreateCentralCashWithdrawalPayload>;

export type CentralCashTransaction = (CentralCashDeposit | CentralCashWithdrawal) & {
  type: 'deposit' | 'withdrawal';
};

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}