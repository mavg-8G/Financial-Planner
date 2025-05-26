
export const LOCAL_STORAGE_KEYS = {
  TRANSACTIONS: 'fiscalFlowTransactions',
  THEME: 'fiscalFlowTheme',
  INCOME_CATEGORIES: 'fiscalFlowIncomeCategories',
  EXPENSE_CATEGORIES: 'fiscalFlowExpenseCategories',
};

export const DEFAULT_INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Gift', 'Other'] as const;
export const DEFAULT_EXPENSE_CATEGORIES = ['Housing', 'Food', 'Transport', 'Utilities', 'Health', 'Entertainment', 'Education', 'Other'] as const;

export type IncomeCategory = string; // Was typeof DEFAULT_INCOME_CATEGORIES[number];
export type ExpenseCategory = string; // Was typeof DEFAULT_EXPENSE_CATEGORIES[number];
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export const DATE_FILTER_OPTIONS = ['Today', 'This Week', 'This Month', 'This Year'] as const;
export type DateFilterOption = typeof DATE_FILTER_OPTIONS[number];
