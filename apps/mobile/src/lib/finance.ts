import type { Account, Transaction } from './types';

export function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function balanceFor(account: Account, transactions: Transaction[]) {
  return transactions.reduce((balance, transaction) => {
    if (transaction.account_id !== account.id) return balance;
    if (transaction.type === 'transfer') {
      return transaction.transfer_direction === 'credit'
        ? balance + Number(transaction.amount)
        : balance - Number(transaction.amount);
    }
    if (transaction.type === 'income' || transaction.type === 'refund') {
      return balance + Number(transaction.amount);
    }
    return balance - Number(transaction.amount);
  }, Number(account.opening_balance));
}

export function readableType(type: Transaction['type']) {
  if (type === 'income') return 'Income';
  if (type === 'expense') return 'Expense';
  if (type === 'refund') return 'Refund';
  return 'Transfer';
}
