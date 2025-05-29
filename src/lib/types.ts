
import type { IncomeCategory, ExpenseCategory, PaymentMethodType } from './constants';

export type TransactionType = 'income' | 'expense';

export interface Currency {
  code: string;
  name: string;
  symbol: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  type: PaymentMethodType;
  initialBalance: number; // Stored in USD
  currentBalance: number; // Stored in USD
}

export interface Transaction {
  id:string;
  type: TransactionType;
  amount: number; // Stored in USD
  category: string;
  date: string; // ISO string format YYYY-MM-DD
  description?: string;
  paymentMethodId: string;
}

export interface Transfer {
  id: string;
  fromPaymentMethodId: string;
  toPaymentMethodId: string;
  amount: number; // Stored in USD
  fee: number; // Stored in USD, Optional, defaults to 0
  date: string; // ISO string format YYYY-MM-DD
  description?: string;
}

export type GoalStatus = 'active' | 'completed' | 'archived';

export interface Goal {
  id: string;
  name: string;
  targetAmount: number; // Stored in USD
  currentAmount: number; // Stored in USD
  targetDate: string; // ISO string format YYYY-MM-DD
  status: GoalStatus;
  description?: string;
  linkedAccountId?: string; // ID of the PaymentMethod/Balance Account
  savingsCategoryId?: string; // Name of the expense category for savings contributions
}

