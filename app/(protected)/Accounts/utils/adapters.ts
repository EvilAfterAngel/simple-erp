// app/(protected)/Accounts/utils/adapters.ts

import {
  CentralCash,
  BankAccount,
  MFSAccount,
  CashAccount,
  PettyCashAccount,
  AvailableAccount,
} from "../types/account-types";

/**
 * Formatted account for use in select dropdowns and forms
 */
export interface FormattedAccount {
  value: string;
  label: string;
  type: string;
  details: {
    name?: string;
    number?: string;
    provider?: string;
    branchName?: string;
    id?: number;
    balance?: string;
  };
}

// Type aliases for backward compatibility
export type FormattedCashAccount = FormattedAccount;
export type FormattedPettyCashAccount = FormattedAccount;

/**
 * Adapt Central Cash for form use
 */
export const adaptCentralCash = (account: CentralCash): FormattedAccount => ({
  value: `centralcash-${account.id}`,
  label: account.name,
  type: "Central Cash",
  details: { name: account.name, id: account.id, balance: account.balance },
});

/**
 * Adapt Bank Account for form use
 */
export const adaptBankAccount = (account: BankAccount): FormattedAccount => ({
  value: `bankaccount-${account.id}`,
  label: `${account.account_name}${account.account_number ? ` (${account.account_number})` : ""}`,
  type: "Bank Transfer",
  details: {
    name: account.account_name,
    number: account.account_number,
    id: account.id,
    balance: account.balance,
  },
});

/**
 * Adapt MFS Account for form use
 */
export const adaptMFSAccount = (account: MFSAccount): FormattedAccount => ({
  value: `mfsaccount-${account.id}`,
  label: `${account.provider_name} (${account.account_number})`,
  type: "Mobile Payment",
  details: {
    provider: account.provider_name,
    number: account.account_number,
    id: account.id,
    balance: account.balance,
  },
});

/**
 * Adapt Cash Account for form use
 */
export const adaptCashAccount = (
  account:
    | CashAccount
    | { id: number; balance: string; branch_name: string; branch?: number },
): FormattedAccount => ({
  value: `cashaccount-${account.id}`,
  label: `Main Drawer - ${account.branch_name}`,
  type: "Cash",
  details: {
    branchName: account.branch_name,
    id: account.id,
    balance: account.balance,
  },
});

/**
 * Adapt multiple Cash Accounts
 */
export const adaptCashAccounts = (
  accounts: CashAccount[],
): FormattedAccount[] => {
  return accounts.map(adaptCashAccount);
};

/**
 * Adapt Petty Cash Account for form use
 */
export const adaptPettyCashAccount = (
  account:
    | PettyCashAccount
    | { id: number; balance: string; branch_name: string; branch?: number },
): FormattedAccount => ({
  value: `pettycashaccount-${account.id}`,
  label: `Petty Cash Fund - ${account.branch_name}`,
  type: "Petty Cash",
  details: {
    branchName: account.branch_name,
    id: account.id,
    balance: account.balance,
  },
});

/**
 * Adapt multiple Petty Cash Accounts
 */
export const adaptPettyCashAccounts = (
  accounts: PettyCashAccount[],
): FormattedAccount[] => {
  return accounts.map(adaptPettyCashAccount);
};

/**
 * Adapt Available Account (from getAvailableAccounts API)
 */
export const adaptAvailableAccount = (
  account: AvailableAccount,
): FormattedAccount => {
  let label = "";
  let type = account.account_type;
  let details: FormattedAccount["details"] = {
    id: account.id,
    balance: account.balance,
  };

  if (account.account_type === "Cash") {
    label = account.branch_name || `Cash Account ${account.id}`;
    details.branchName = account.branch_name;
  } else if (account.account_type === "Petty Cash") {
    label = account.branch_name || `Petty Cash ${account.id}`;
    details.branchName = account.branch_name;
  } else if (account.account_type === "Central Cash") {
    label = account.account_name;
    details.name = account.account_name;
  } else if (account.account_type === "Mobile Payment") {
    label = `${account.provider_name || "MFS"} - ${account.account_number}`;
    details.provider = account.provider_name;
    details.number = account.account_number;
  } else if (
    ["Bank Transfer", "Card", "Cheque"].includes(account.account_type)
  ) {
    label = account.account_name;
    details.name = account.account_name;
    details.number = account.account_number;
  } else if (account.account_type === "Project Fund") {
    label = account.account_name;
    details.name = account.account_name;
  } else {
    label = account.account_name || `Account ${account.id}`;
  }

  return {
    value: `${account.account_type.toLowerCase().replace(/\s/g, "-")}-${account.id}`,
    label,
    type,
    details,
  };
};

/**
 * Build account payload for transfer API
 */
export const buildAccountPayload = (account: FormattedAccount): any => {
  const { type, details } = account;

  switch (type) {
    case "Mobile Payment":
      return {
        account_type: "Mobile Payment",
        account_number: details.number,
        provider_name: details.provider,
      };
    case "Bank Transfer":
    case "Card":
    case "Cheque":
      return {
        account_type: type,
        account_name: details.name,
        account_number: details.number,
      };
    case "Central Cash":
      return {
        account_type: "Central Cash",
        account_name: details.name,
      };
    case "Cash":
      return {
        account_type: "Cash",
      };
    case "Petty Cash":
      return {
        account_type: "Petty Cash",
      };
    case "Project Fund":
      return {
        account_type: "Project Fund",
        account_name: details.name,
      };
    default:
      throw new Error(`Unhandled account type: ${type}`);
  }
};

/**
 * Parse account value string to get type and ID
 * Format: "accounttype-id" (e.g., "centralcash-1", "bankaccount-5")
 */
export const parseAccountValue = (
  value: string,
): { type: string; id: number } | null => {
  const lastHyphenIndex = value.lastIndexOf("-");
  if (lastHyphenIndex === -1) return null;

  const type = value.substring(0, lastHyphenIndex);
  const idStr = value.substring(lastHyphenIndex + 1);
  const id = parseInt(idStr, 10);

  if (isNaN(id)) return null;

  return { type, id };
};

/**
 * Get account type display name from value
 */
export const getAccountTypeDisplay = (value: string): string => {
  const parsed = parseAccountValue(value);
  if (!parsed) return value;

  const typeMap: Record<string, string> = {
    centralcash: "Central Cash",
    bankaccount: "Bank Account",
    mfsaccount: "MFS Account",
    cashaccount: "Cash Account",
    pettycashaccount: "Petty Cash Account",
    projectaccount: "Project Fund",
  };

  return typeMap[parsed.type] || parsed.type;
};

/**
 * Filter accounts by type
 */
export const filterAccountsByType = (
  accounts: FormattedAccount[],
  type: string,
): FormattedAccount[] => {
  return accounts.filter((account) => account.type === type);
};

/**
 * Get unique account types from accounts list
 */
export const getUniqueAccountTypes = (
  accounts: FormattedAccount[],
): string[] => {
  return [...new Set(accounts.map((account) => account.type))];
};

/**
 * Sort accounts by type then label
 */
export const sortAccounts = (
  accounts: FormattedAccount[],
): FormattedAccount[] => {
  return [...accounts].sort((a, b) => {
    if (a.type !== b.type) return a.type.localeCompare(b.type);
    return a.label.localeCompare(b.label);
  });
};

/**
 * Search accounts by label
 */
export const searchAccounts = (
  accounts: FormattedAccount[],
  searchTerm: string,
): FormattedAccount[] => {
  if (!searchTerm.trim()) return accounts;
  const term = searchTerm.toLowerCase();
  return accounts.filter(
    (account) =>
      account.label.toLowerCase().includes(term) ||
      account.type.toLowerCase().includes(term) ||
      account.details.name?.toLowerCase().includes(term) ||
      account.details.number?.toLowerCase().includes(term) ||
      account.details.provider?.toLowerCase().includes(term),
  );
};
