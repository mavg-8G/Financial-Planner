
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

export type DebtType = 'Loan' | 'Credit Card' | 'Installment' | 'Other';

export interface Debt {
  id: string;
  name: string;
  type: DebtType;
  totalAmount: number; // Original principal or credit limit, in USD
  currentBalance: number; // Current amount owed, in USD
  interestRate?: number; // Annual percentage rate (e.g., 19.5 for 19.5%)
  minimumPayment?: number; // Minimum payment amount, in USD
  dueDate?: string; // YYYY-MM-DD, for next payment (loans/installments)
  // Credit Card specific fields
  statementClosingDate?: number; // Day of the month (1-31)
  paymentDueDateOffsetDays?: number; // Number of days after statement closing date for payment due
  linkedAccountId?: string; // Optional ID of a BalanceAccount
}
