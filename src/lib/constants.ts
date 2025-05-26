export const LOCAL_STORAGE_KEYS = {
  TRANSACTIONS: 'fiscalFlowTransactions',
  THEME: 'fiscalFlowTheme',
};

export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Gift', 'Other'] as const;
export const EXPENSE_CATEGORIES = ['Housing', 'Food', 'Transport', 'Utilities', 'Health', 'Entertainment', 'Education', 'Other'] as const;

export type IncomeCategory = typeof INCOME_CATEGORIES[number];
export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number];
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export const DATE_FILTER_OPTIONS = ['Today', 'This Week', 'This Month', 'This Year'] as const;
export type DateFilterOption = typeof DATE_FILTER_OPTIONS[number];
