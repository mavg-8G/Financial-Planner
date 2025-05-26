import type { IncomeCategory, ExpenseCategory } from './constants';

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: IncomeCategory | ExpenseCategory;
  date: string; // ISO string format YYYY-MM-DD
  description?: string;
}
