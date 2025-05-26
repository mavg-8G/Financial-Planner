
// IncomeCategory and ExpenseCategory are now just strings, as defined in constants.ts
// Their specific values are managed dynamically by CategoryProvider.
import type { IncomeCategory, ExpenseCategory } from './constants';

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string; // Was IncomeCategory | ExpenseCategory; now string as categories are dynamic
  date: string; // ISO string format YYYY-MM-DD
  description?: string;
}
