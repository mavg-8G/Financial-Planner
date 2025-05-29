
import { z } from 'zod';
import { PAYMENT_METHOD_TYPES, GOAL_ID_PREFIX, DEBT_TYPES } from './constants';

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
  toPaymentMethodId: z.string().min(1, { message: "Destination account or goal is required." }), // Can be a payment method ID or a prefixed goal ID
  amount: z.coerce.number().positive({ message: "Transfer amount must be positive." }),
  fee: z.coerce.number().min(0, { message: "Fee cannot be negative." }).optional().default(0),
  date: z.string().min(1, { message: "Date is required." }),
  description: z.string().optional(),
}).refine(data => {
    // Only apply same account check if destination is not a goal
    if (!data.toPaymentMethodId.startsWith(GOAL_ID_PREFIX)) {
        return data.fromPaymentMethodId !== data.toPaymentMethodId;
    }
    return true;
}, {
  message: "Source and destination balance accounts cannot be the same.",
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

export const WithdrawFromGoalSchema = z.object({
  // amountToWithdraw is determined by goal.currentAmount, not user input in this form
  destinationAccountId: z.string().min(1, { message: "Destination account is required."}),
  date: z.string().min(1, {message: "Withdrawal date is required."}),
  description: z.string().optional(),
});

export const DebtSchema = z.object({
  name: z.string().min(1, { message: 'Debt name is required.' }),
  type: z.enum(DEBT_TYPES, { message: 'Invalid debt type.' }),
  totalAmount: z.coerce.number().positive({ message: 'Total amount must be positive.' }),
  currentBalance: z.coerce.number().min(0, { message: 'Current balance cannot be negative (for what is owed).' }), // Amount owed is usually positive
  interestRate: z.coerce.number().min(0).optional(),
  minimumPayment: z.coerce.number().min(0).optional(),
  dueDate: z.string().optional(),
  statementClosingDate: z.coerce.number().int().min(1).max(31).optional(),
  paymentDueDateOffsetDays: z.coerce.number().int().min(0).optional(),
  linkedAccountId: z.string().optional(),
});
