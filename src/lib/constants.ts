
import type { PaymentMethod, Currency, DebtType } from '@/lib/types';

export const LOCAL_STORAGE_KEYS = {
  TRANSACTIONS: 'fiscalFlowTransactions',
  THEME: 'fiscalFlowTheme',
  INCOME_CATEGORIES: 'fiscalFlowIncomeCategories',
  EXPENSE_CATEGORIES: 'fiscalFlowExpenseCategories',
  PAYMENT_METHODS: 'fiscalFlowPaymentMethods',
  TRANSFERS: 'fiscalFlowTransfers',
  DEFAULT_CURRENCY: 'fiscalFlowDefaultCurrency',
  CONVERSION_RATES: 'fiscalFlowConversionRates',
  LANGUAGE_PREFERENCE: 'fiscalFlowLanguagePreference',
  FINANCIAL_GOALS: 'fiscalFlowFinancialGoals',
  DEBTS_AND_LOANS: 'fiscalFlowDebtsAndLoans',
};

// Default categories - ensure "Internal Transfer In/Out" and "Transfer Fee" exist for transfers
// Add "Savings for Goal" for goal contributions
export const DEFAULT_INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Gift', 'Internal Transfer In', 'Goal Withdrawal', 'Other'] as const;
export const DEFAULT_EXPENSE_CATEGORIES = ['Housing', 'Food', 'Transport', 'Utilities', 'Health', 'Entertainment', 'Education', 'Internal Transfer Out', 'Transfer Fee', 'Savings for Goal', 'Debt Payment', 'Other'] as const;

export type IncomeCategory = string;
export type ExpenseCategory = string;
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export const DATE_FILTER_OPTIONS = ['Today', 'This Week', 'This Month', 'This Year'] as const;
export type DateFilterOption = typeof DATE_FILTER_OPTIONS[number];

export const PAYMENT_METHOD_TYPES = ['Bank Account', 'Credit Card', 'Cash', 'Investment Account', 'Other'] as const;
export type PaymentMethodType = typeof PAYMENT_METHOD_TYPES[number];

export const DEBT_TYPES: ReadonlyArray<DebtType> = ['Loan', 'Credit Card', 'Installment', 'Other'] as const;


export const DEFAULT_PAYMENT_METHODS: ReadonlyArray<PaymentMethod> = [
  {
    id: 'c7b5c6e0-03c7-4ba3-9d8c-2f0792a7a520',
    name: 'Cash',
    type: 'Cash',
    initialBalance: 500,    // USD
    currentBalance: 500,    // USD
  },
  {
    id: 'a2f8e4d1-5e9c-4b7a-8d0f-3c1e9a0b7d5e',
    name: 'Bank Account #1',
    type: 'Bank Account',
    initialBalance: 2500,   // USD
    currentBalance: 2500,   // USD
  },
  {
    id: 'f3d9c1a0-7b6e-4c5d-8e9f-2a1b0c8d7e4f',
    name: 'Credit Card Mastercard',
    type: 'Credit Card',
    initialBalance: -200,   // USD (representing debt on a balance account)
    currentBalance: -200,   // USD
  },
] as const;


export const popularCurrencies: ReadonlyArray<Currency> = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: 'CN¥' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
] as const;

export type PopularCurrency = typeof popularCurrencies[number];

export const APP_LANGUAGES: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
] as const;

export type AppLanguageCode = typeof APP_LANGUAGES[number]['code'];

export const GOAL_ID_PREFIX = 'goal__';
