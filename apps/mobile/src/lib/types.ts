export type Account = {
  id: string;
  name: string;
  type: string;
  currency: string;
  opening_balance: number;
};

export type EntryType = 'expense' | 'income' | 'refund';
export type MobileTab = 'home' | 'accounts' | 'transactions' | 'categories' | 'payees';

export type Transaction = {
  id: string;
  account_id: string;
  type: 'income' | 'expense' | 'transfer' | 'refund';
  amount: number;
  currency: string;
  occurred_at: string;
  payee: string | null;
  description: string | null;
  transfer_direction: 'debit' | 'credit' | null;
};

export type Category = {
  id: string;
  user_id: string | null;
  name: string;
  parent_id: string | null;
  kind: 'income' | 'expense' | 'both';
  archived: boolean;
};

export type Payee = {
  id: string;
  name: string;
  default_category_id: string | null;
  archived: boolean;
};

export type MonthlyTransaction = Pick<Transaction, 'type' | 'amount' | 'currency' | 'occurred_at'>;
