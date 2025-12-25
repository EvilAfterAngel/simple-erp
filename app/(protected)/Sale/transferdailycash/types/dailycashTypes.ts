// app\(protected)\Sale\transferdailycash\types\dailycashTypes.ts
interface CreateAccountTransferPayload {
  branch_name: string;
  user: number;
  amount: number;
  from_account: AccountTransferAccount;
  to_account: AccountTransferAccount;
  notes?: string;
}

type AccountTransferAccount = 
  | { account_type: 'Cash' }
  | { account_type: 'Petty Cash' }
  | { account_type: 'Central Cash'; account_name: string }
  | { account_type: 'Bank Transfer'; account_name: string; account_number?: string }
  | { account_type: 'Mobile Payment'; account_number: string; provider_name: string };