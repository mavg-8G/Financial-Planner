
import type { PaymentMethod } from '@/lib/types';

export const LOCAL_STORAGE_KEYS = {
  TRANSACTIONS: 'fiscalFlowTransactions',
  THEME: 'fiscalFlowTheme',
  INCOME_CATEGORIES: 'fiscalFlowIncomeCategories',
  EXPENSE_CATEGORIES: 'fiscalFlowExpenseCategories',
  PAYMENT_METHODS: 'fiscalFlowPaymentMethods',
  TRANSFERS: 'fiscalFlowTransfers',
  DEFAULT_CURRENCY: 'fiscalFlowDefaultCurrency', // Added key for default currency
};

export const DEFAULT_INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Gift', 'Internal Transfer In', 'Other'] as const;
export const DEFAULT_EXPENSE_CATEGORIES = ['Housing', 'Food', 'Transport', 'Utilities', 'Health', 'Entertainment', 'Education', 'Internal Transfer Out', 'Transfer Fee', 'Other'] as const;

export type IncomeCategory = string;
export type ExpenseCategory = string;
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export const DATE_FILTER_OPTIONS = ['Today', 'This Week', 'This Month', 'This Year'] as const;
export type DateFilterOption = typeof DATE_FILTER_OPTIONS[number];

export const PAYMENT_METHOD_TYPES = ['Bank Account', 'Credit Card', 'Cash', 'Investment Account', 'Other'] as const;
export type PaymentMethodType = typeof PAYMENT_METHOD_TYPES[number];

export const DEFAULT_PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'c7b5c6e0-03c7-4ba3-9d8c-2f0792a7a520', // Example UUID
    name: 'Cash',
    type: 'Cash',
    initialBalance: 500,
    currentBalance: 500,
  },
  {
    id: 'a2f8e4d1-5e9c-4b7a-8d0f-3c1e9a0b7d5e', // Example UUID
    name: 'Bank Account #1',
    type: 'Bank Account',
    initialBalance: 2500,
    currentBalance: 2500,
  },
  {
    id: 'f3d9c1a0-7b6e-4c5d-8e9f-2a1b0c8d7e4f', // Example UUID
    name: 'Credit Card Mastercard',
    type: 'Credit Card',
    initialBalance: -200, // Example of a debt
    currentBalance: -200,
  },
] as const;

