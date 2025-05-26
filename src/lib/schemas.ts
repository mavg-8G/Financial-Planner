
import { z } from 'zod';
// Categories are now dynamic, so z.enum with a fixed list is no longer appropriate here.
// The form's select dropdown will ensure a valid category is chosen from the dynamic list.

export const TransactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.coerce.number().positive({ message: 'Amount must be positive' }),
  category: z.string().min(1, { message: 'Category is required' }), // Changed from z.enum
  date: z.string().min(1, { message: 'Date is required' }),
  description: z.string().optional(),
});

export const IncomeTransactionSchema = TransactionSchema.extend({
  type: z.literal('income'),
  // category: z.enum(INCOME_CATEGORIES, { message: 'Invalid income category' }), // This will be validated by the form's available options
});

export const ExpenseTransactionSchema = TransactionSchema.extend({
  type: z.literal('expense'),
  // category: z.enum(EXPENSE_CATEGORIES, { message: 'Invalid expense category' }), // This will be validated by the form's available options
});
