
"use client";
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { format } from 'date-fns';
import { CalendarIcon, PlusCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { TransactionType, Transaction } from '@/lib/types';
import { IncomeTransactionSchema, ExpenseTransactionSchema } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { useTransactions } from '@/contexts/transactions-provider';
import { useCategories } from '@/contexts/category-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider'; // Added

interface TransactionFormProps {
  type: TransactionType;
  onSuccess?: () => void;
}

type FormData = z.infer<typeof IncomeTransactionSchema> | z.infer<typeof ExpenseTransactionSchema>;

export function TransactionForm({ type, onSuccess }: TransactionFormProps) {
  const { addTransaction } = useTransactions();
  const { incomeCategories, expenseCategories } = useCategories();
  const { paymentMethods } = usePaymentMethods(); // Added
  const { toast } = useToast();

  const schema = type === 'income' ? IncomeTransactionSchema : ExpenseTransactionSchema;
  const categories = type === 'income' ? incomeCategories : expenseCategories;

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: type,
      amount: 0,
      category: categories.length > 0 ? categories[0] : '',
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
      paymentMethodId: paymentMethods.length > 0 ? paymentMethods[0].id : '', // Added
    },
  });

  React.useEffect(() => {
    if (categories.length > 0 && !form.getValues('category')) {
      form.resetField('category', { defaultValue: categories[0] });
    } else if (categories.length === 0 && form.getValues('category')) {
       form.resetField('category', { defaultValue: '' });
    }
  }, [categories, form]);

  React.useEffect(() => { // Added for payment methods
    if (paymentMethods.length > 0 && !form.getValues('paymentMethodId')) {
      form.resetField('paymentMethodId', { defaultValue: paymentMethods[0].id });
    } else if (paymentMethods.length === 0 && form.getValues('paymentMethodId')) {
       form.resetField('paymentMethodId', { defaultValue: '' });
    }
  }, [paymentMethods, form]);


  const onSubmit = (data: FormData) => {
    if (!data.category) {
        toast({
            title: "Category Required",
            description: "Please select a category for the transaction.",
            variant: "destructive",
        });
        return;
    }
    if (!data.paymentMethodId) { // Added check for payment method
        toast({
            title: "Payment Method Required",
            description: "Please select a payment method for the transaction.",
            variant: "destructive",
        });
        return;
    }
    try {
      const transactionData: Omit<Transaction, 'id'> = {
        ...data,
        amount: Number(data.amount),
        date: data.date,
        paymentMethodId: data.paymentMethodId, // Ensure it's passed
      };
      addTransaction(transactionData);
      toast({
        title: `${type === 'income' ? 'Income' : 'Expense'} Added`,
        description: `${data.category}: $${data.amount.toFixed(2)}`,
      });
      form.reset({
         type: type,
         amount: 0,
         category: categories.length > 0 ? categories[0] : '',
         date: format(new Date(), 'yyyy-MM-dd'),
         description: '',
         paymentMethodId: paymentMethods.length > 0 ? paymentMethods[0].id : '', // Reset payment method
      });
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error("Error adding transaction:", error);
      toast({
        title: "Error",
        description: `Failed to add ${type}.`,
        variant: "destructive",
      });
    }
  };

  const disableForm = categories.length === 0 || paymentMethods.length === 0;
  let disabledMessage = "";
  if (categories.length === 0 && paymentMethods.length === 0) {
    disabledMessage = "Please add categories and payment methods."
  } else if (categories.length === 0) {
    disabledMessage = "Please add categories in the 'Categories' section.";
  } else if (paymentMethods.length === 0) {
    disabledMessage = "Please add payment methods in the 'Payment Methods' section.";
  }


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount</FormLabel>
              <FormControl>
                <Input type="number" placeholder="0.00" {...field} step="0.01" value={field.value === 0 ? '' : field.value} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} value={field.value} disabled={categories.length === 0}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={categories.length > 0 ? `Select ${type} category` : `No ${type} categories`} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {categories.length === 0 && !paymentMethods.length && <FormMessage />}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField // Added Payment Method Field
          control={form.control}
          name="paymentMethodId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Payment Method</FormLabel>
              <Select onValueChange={field.onChange} value={field.value} disabled={paymentMethods.length === 0}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={paymentMethods.length > 0 ? "Select payment method" : "No payment methods"} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {paymentMethods.map((pm) => (
                    <SelectItem key={pm.id} value={pm.id}>
                      {pm.name} ({pm.type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {paymentMethods.length === 0 && !categories.length && <FormMessage />}
              <FormMessage />
            </FormItem>
          )}
        />


        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Date</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full pl-3 text-left font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      {field.value ? (
                        format(new Date(field.value), "PPP")
                      ) : (
                        <span>Pick a date</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value ? new Date(field.value) : undefined}
                    onSelect={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Groceries, Monthly Salary" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        {disableForm && (
            <p className="text-sm text-destructive text-center px-2 py-1 bg-destructive/10 rounded-md">
              {disabledMessage}
            </p>
        )}

        <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" disabled={disableForm}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add {type === 'income' ? 'Income' : 'Expense'}
        </Button>
      </form>
    </Form>
  );
}
