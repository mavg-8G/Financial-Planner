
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
  name: z.string().min(1, { message: 'Balance account name is required' }),
  type: z.enum(PAYMENT_METHOD_TYPES, { message: 'Invalid balance account type' }),
  initialBalance: z.coerce.number({ invalid_type_error: 'Initial balance must be a number.' }),
});

export const TransferSchema = z.object({
  fromPaymentMethodId: z.string().min(1, { message: "Source account is required." }),
  toPaymentMethodId: z.string().min(1, { message: "Destination account is required." }),
  amount: z.coerce.number().positive({ message: "Transfer amount must be positive." }),
  fee: z.coerce.number().min(0, { message: "Fee cannot be negative." }).optional().default(0),
  date: z.string().min(1, { message: "Date is required." }),
  description: z.string().optional(),
}).refine(data => data.fromPaymentMethodId !== data.toPaymentMethodId, {
  message: "Source and destination accounts cannot be the same.",
  path: ["toPaymentMethodId"],
});

export const GoalSchema = z.object({
  name: z.string().min(1, { message: 'Goal name is required.' }),
  targetAmount: z.coerce.number().positive({ message: 'Target amount must be positive.' }),
  targetDate: z.string().min(1, { message: 'Target date is required.' }),
  description: z.string().optional(),
  linkedAccountId: z.string().optional(),
  savingsCategoryId: z.string().optional(),
});

