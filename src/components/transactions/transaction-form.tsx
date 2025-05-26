"use client";
import type React from 'react';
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
import { IncomeTransactionSchema, ExpenseTransactionSchema, type TransactionSchema as ZodTransactionSchema } from '@/lib/schemas';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useTransactions } from '@/contexts/transactions-provider';

interface TransactionFormProps {
  type: TransactionType;
  onSuccess?: () => void;
}

type FormData = z.infer<typeof IncomeTransactionSchema> | z.infer<typeof ExpenseTransactionSchema>;

export function TransactionForm({ type, onSuccess }: TransactionFormProps) {
  const { addTransaction } = useTransactions();
  const { toast } = useToast();

  const schema = type === 'income' ? IncomeTransactionSchema : ExpenseTransactionSchema;
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: type,
      amount: 0,
      category: categories[0],
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
    },
  });

  const onSubmit = (data: FormData) => {
    try {
      // The date from the form is already a string 'yyyy-MM-dd' due to how Calendar value is set
      // Ensure date is correctly formatted if it's a Date object (though it shouldn't be here)
      const transactionData: Omit<Transaction, 'id'> = {
        ...data,
        amount: Number(data.amount),
        date: data.date, // Already string 'yyyy-MM-dd'
      };
      addTransaction(transactionData);
      toast({
        title: `${type === 'income' ? 'Income' : 'Expense'} Added`,
        description: `${data.category}: $${data.amount.toFixed(2)}`,
      });
      form.reset();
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
                <Input type="number" placeholder="0.00" {...field} step="0.01" />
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
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={`Select ${type} category`} />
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
                        format(new Date(field.value), "PPP") // Ensure date is parsed correctly for display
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
                    selected={field.value ? new Date(field.value) : undefined} // Ensure date is parsed for Calendar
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

        <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
          <PlusCircle className="mr-2 h-4 w-4" />
          Add {type === 'income' ? 'Income' : 'Expense'}
        </Button>
      </form>
    </Form>
  );
}
