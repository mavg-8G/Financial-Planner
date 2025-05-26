
export const LOCAL_STORAGE_KEYS = {
  TRANSACTIONS: 'fiscalFlowTransactions',
  THEME: 'fiscalFlowTheme',
  INCOME_CATEGORIES: 'fiscalFlowIncomeCategories',
  EXPENSE_CATEGORIES: 'fiscalFlowExpenseCategories',
  PAYMENT_METHODS: 'fiscalFlowPaymentMethods', // New key
};

export const DEFAULT_INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Gift', 'Other'] as const;
export const DEFAULT_EXPENSE_CATEGORIES = ['Housing', 'Food', 'Transport', 'Utilities', 'Health', 'Entertainment', 'Education', 'Other'] as const;

export type IncomeCategory = string;
export type ExpenseCategory = string;
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export const DATE_FILTER_OPTIONS = ['Today', 'This Week', 'This Month', 'This Year'] as const;
export type DateFilterOption = typeof DATE_FILTER_OPTIONS[number];

export const PAYMENT_METHOD_TYPES = ['Bank Account', 'Credit Card', 'Cash', 'Investment Account', 'Other'] as const;
export type PaymentMethodType = typeof PAYMENT_METHOD_TYPES[number];

// It's good to start with an empty array or a very basic default if any.
// For now, let's assume users will add their own.
export const DEFAULT_PAYMENT_METHODS = [] as const;
