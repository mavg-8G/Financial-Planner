import { z } from 'zod';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from './constants';

export const TransactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.coerce.number().positive({ message: 'Amount must be positive' }),
  category: z.string().min(1, { message: 'Category is required' }),
  date: z.string().min(1, { message: 'Date is required' }),
  description: z.string().optional(),
});

export const IncomeTransactionSchema = TransactionSchema.extend({
  type: z.literal('income'),
  category: z.enum(INCOME_CATEGORIES, { message: 'Invalid income category' }),
});

export const ExpenseTransactionSchema = TransactionSchema.extend({
  type: z.literal('expense'),
  category: z.enum(EXPENSE_CATEGORIES, { message: 'Invalid expense category' }),
});
