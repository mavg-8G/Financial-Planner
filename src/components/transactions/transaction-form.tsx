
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
import { IncomeTransactionSchema, ExpenseTransactionSchema } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { useTransactions } from '@/contexts/transactions-provider';
import { useCategories } from '@/contexts/category-provider'; // Added

interface TransactionFormProps {
  type: TransactionType;
  onSuccess?: () => void;
}

type FormData = z.infer<typeof IncomeTransactionSchema> | z.infer<typeof ExpenseTransactionSchema>;

export function TransactionForm({ type, onSuccess }: TransactionFormProps) {
  const { addTransaction } = useTransactions();
  const { incomeCategories, expenseCategories } = useCategories(); // Use categories from context
  const { toast } = useToast();

  const schema = type === 'income' ? IncomeTransactionSchema : ExpenseTransactionSchema;
  const categories = type === 'income' ? incomeCategories : expenseCategories;

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: type,
      amount: 0,
      category: categories.length > 0 ? categories[0] : '', // Use dynamic categories
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
    },
  });

  // Update default category if categories list changes (e.g. after initial load from local storage)
  React.useEffect(() => {
    if (categories.length > 0 && !form.getValues('category')) {
      form.resetField('category', { defaultValue: categories[0] });
    } else if (categories.length === 0 && form.getValues('category')) {
       form.resetField('category', { defaultValue: '' });
    }
  }, [categories, form]);


  const onSubmit = (data: FormData) => {
    if (!data.category) {
        toast({
            title: "Category Required",
            description: "Please select a category for the transaction.",
            variant: "destructive",
        });
        return;
    }
    try {
      const transactionData: Omit<Transaction, 'id'> = {
        ...data,
        amount: Number(data.amount),
        date: data.date,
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
                    <SelectValue placeholder={categories.length > 0 ? `Select ${type} category` : `No ${type} categories available`} />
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
              {categories.length === 0 && <p className="text-sm text-muted-foreground">Please add categories in the 'Categories' section.</p>}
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

        <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" disabled={categories.length === 0}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add {type === 'income' ? 'Income' : 'Expense'}
        </Button>
      </form>
    </Form>
  );
}
