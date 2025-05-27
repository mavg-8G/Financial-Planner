
import { z } from 'zod';
import { PAYMENT_METHOD_TYPES } from './constants';

export const TransactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.coerce.number().positive({ message: 'Amount must be positive' }),
  category: z.string().min(1, { message: 'Category is required' }),
  date: z.string().min(1, { message: 'Date is required' }),
  description: z.string().optional(),
  paymentMethodId: z.string().min(1, { message: 'Payment method is required' }),
});

export const IncomeTransactionSchema = TransactionSchema.extend({
  type: z.literal('income'),
});

export const ExpenseTransactionSchema = TransactionSchema.extend({
  type: z.literal('expense'),
});

export const PaymentMethodSchema = z.object({
  name: z.string().min(1, { message: 'Payment method name is required' }),
  type: z.enum(PAYMENT_METHOD_TYPES, { message: 'Invalid payment method type' }),
  initialBalance: z.coerce.number({ invalid_type_error: 'Initial balance must be a number.' }),
});

