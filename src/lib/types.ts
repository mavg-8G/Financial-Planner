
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
  initialBalance: number;
  currentBalance: number; // This will be updated by transactions and transfers
}

export interface Transaction {
  id:string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // ISO string format YYYY-MM-DD
  description?: string;
  paymentMethodId: string; 
}

export interface Transfer {
  id: string;
  fromPaymentMethodId: string;
  toPaymentMethodId: string;
  amount: number;
  fee: number; // Optional, defaults to 0
  date: string; // ISO string format YYYY-MM-DD
  description?: string;
}
