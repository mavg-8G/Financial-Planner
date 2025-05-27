
"use client";
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { format } from 'date-fns';
import { CalendarIcon, PlusCircle, Save } from 'lucide-react';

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
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCurrency } from '@/contexts/currency-provider'; // Import useCurrency

interface TransactionFormProps {
  type: TransactionType; 
  mode: 'add' | 'edit';
  transactionToEdit?: Transaction | null; // This will have amount in USD
  onFormSubmitSuccess?: () => void;
}

// FormData amount will be in selectedCurrency
type FormData = z.infer<typeof IncomeTransactionSchema> | z.infer<typeof ExpenseTransactionSchema>;

export function TransactionForm({ type, mode, transactionToEdit, onFormSubmitSuccess }: TransactionFormProps) {
  const { addTransaction, editTransaction } = useTransactions();
  const { incomeCategories, expenseCategories } = useCategories();
  const { paymentMethods } = usePaymentMethods();
  const { toast } = useToast();
  const { convertFromUSD, selectedCurrency, formatCurrency } = useCurrency(); // Get currency context
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentTransactionType = mode === 'edit' && transactionToEdit ? transactionToEdit.type : type;
  const schema = currentTransactionType === 'income' ? IncomeTransactionSchema : ExpenseTransactionSchema;
  const categories = currentTransactionType === 'income' ? incomeCategories : expenseCategories;

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    // Default values are set in useEffect
  });

  useEffect(() => {
    if (mode === 'edit' && transactionToEdit) {
      // transactionToEdit.amount is in USD, convert for form display
      const displayAmount = convertFromUSD(transactionToEdit.amount, selectedCurrency.code);
      form.reset({
        type: transactionToEdit.type,
        amount: displayAmount, // Amount in selected currency for form
        category: transactionToEdit.category,
        date: format(new Date(transactionToEdit.date), 'yyyy-MM-dd'),
        description: transactionToEdit.description || '',
        paymentMethodId: transactionToEdit.paymentMethodId,
      });
    } else { 
      form.reset({
        type: type,
        amount: 0, // Amount in selected currency for form
        category: categories.length > 0 ? categories[0] : '',
        date: format(new Date(), 'yyyy-MM-dd'),
        description: '',
        paymentMethodId: paymentMethods.length > 0 ? paymentMethods[0].id : '',
      });
    }
  }, [mode, transactionToEdit, form.reset, type, categories, paymentMethods, convertFromUSD, selectedCurrency.code]);

  const onSubmit = (data: FormData) => { // data.amount is in selectedCurrency
    if (!mounted) return;

    if (!data.category) {
        toast({
            title: "Category Required",
            description: "Please select a category for the transaction.",
            variant: "destructive",
        });
        return;
    }
    if (!data.paymentMethodId) {
        toast({
            title: "Payment Method Required",
            description: "Please select a payment method for the transaction.",
            variant: "destructive",
        });
        return;
    }
    try {
      // `addTransaction` and `editTransaction` expect amount in selectedCurrency and will convert it to USD
      const transactionDataPayload = {
        type: data.type, 
        amount: Number(data.amount), // This is in selectedCurrency
        category: data.category,
        date: data.date, 
        description: data.description,
        paymentMethodId: data.paymentMethodId,
      };

      if (mode === 'edit' && transactionToEdit) {
        editTransaction(transactionToEdit.id, transactionDataPayload as Omit<Transaction, 'id'>);
        toast({
          title: `${transactionDataPayload.type === 'income' ? 'Income' : 'Expense'} Updated`,
          description: `${data.category}: ${selectedCurrency.symbol}${Number(data.amount).toFixed(2)}`,
        });
      } else { 
        addTransaction(transactionDataPayload as Omit<Transaction, 'id'>);
        toast({
          title: `${transactionDataPayload.type === 'income' ? 'Income' : 'Expense'} Added`,
          description: `${data.category}: ${selectedCurrency.symbol}${Number(data.amount).toFixed(2)}`,
        });
      }
      
      if (onFormSubmitSuccess) {
        onFormSubmitSuccess(); 
      }
      
      if (mode === 'add') { 
        form.reset({
           type: type,
           amount: 0,
           category: categories.length > 0 ? categories[0] : '',
           date: format(new Date(), 'yyyy-MM-dd'),
           description: '',
           paymentMethodId: paymentMethods.length > 0 ? paymentMethods[0].id : '',
        });
      }

    } catch (error) {
      console.error("Error processing transaction:", error);
      toast({
        title: "Error",
        description: `Failed to ${mode === 'add' ? 'add' : 'update'} ${currentTransactionType}.`,
        variant: "destructive",
      });
    }
  };

  const disableFormDueToMissingData = categories.length === 0 || paymentMethods.length === 0;
  let disabledMessage = "";
  if (categories.length === 0 && paymentMethods.length === 0) {
    disabledMessage = "Please add categories and payment methods."
  } else if (categories.length === 0) {
    disabledMessage = "Please add categories in the 'Categories' section.";
  } else if (paymentMethods.length === 0) {
    disabledMessage = "Please add payment methods in the 'Payment Methods' section.";
  }

  const formDisabled = !mounted || disableFormDueToMissingData;

  const buttonText = mode === 'add' 
    ? `Add ${currentTransactionType === 'income' ? 'Income' : 'Expense'}` 
    : 'Save Changes';
  const ButtonIcon = mode === 'add' ? PlusCircle : Save;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount ({selectedCurrency.symbol})</FormLabel>
              <FormControl>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  {...field} 
                  value={
                    field.value === undefined 
                      ? '' 
                      : (field.value === 0 && mode === 'add' ? '' : String(field.value))
                  }
                  onChange={e => field.onChange(parseFloat(e.target.value) || 0)} 
                />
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
              <Select
                key={`category-${mode}-${transactionToEdit?.id || 'add'}-${mounted}-${currentTransactionType}`}
                onValueChange={field.onChange}
                value={field.value}
                disabled={!mounted || categories.length === 0}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue 
                      placeholder={
                        !mounted 
                          ? "Loading..." 
                          : (categories.length > 0 ? `Select ${currentTransactionType} category` : `No ${currentTransactionType} categories`)
                      } 
                    />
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
          name="paymentMethodId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Payment Method</FormLabel>
              <Select
                key={`paymentMethod-${mode}-${transactionToEdit?.id || 'add'}-${mounted}`}
                onValueChange={field.onChange}
                value={field.value}
                disabled={!mounted || paymentMethods.length === 0}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue 
                      placeholder={
                        !mounted
                          ? "Loading..."
                          : (paymentMethods.length > 0 ? "Select payment method" : "No payment methods")
                      }
                    />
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
                      disabled={!mounted}
                    >
                      {field.value && mounted ? (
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
                    disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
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
                <Input 
                  placeholder="e.g., Groceries, Monthly Salary" 
                  {...field} 
                  value={field.value ?? ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        {disableFormDueToMissingData && mounted && (
            <p className="text-sm text-destructive text-center px-2 py-1 bg-destructive/10 rounded-md">
              {disabledMessage}
            </p>
        )}

        <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" disabled={formDisabled}>
          <ButtonIcon className="mr-2 h-4 w-4" />
          {buttonText}
        </Button>
      </form>
    </Form>
  );
}
