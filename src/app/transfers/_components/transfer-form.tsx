
"use client";
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { format } from 'date-fns';
import { CalendarIcon, Send } from 'lucide-react';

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
// Removed useToast import, not directly used here
import { TransferSchema } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useTransfers } from '@/contexts/transfer-provider';
import { useCurrency } from '@/contexts/currency-provider'; // Import useCurrency

// FormData amounts will be in selectedCurrency
type TransferFormData = z.infer<typeof TransferSchema>;

export function TransferForm() {
  const { paymentMethods, formatCurrency: formatPaymentMethodBalance } = usePaymentMethods(); // Renamed to avoid conflict
  const { addTransfer } = useTransfers();
  const { selectedCurrency, formatCurrency } = useCurrency(); // Use formatCurrency for display consistently
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const form = useForm<TransferFormData>({
    resolver: zodResolver(TransferSchema),
    defaultValues: {
      fromPaymentMethodId: '',
      toPaymentMethodId: '',
      amount: 0, // In selectedCurrency
      fee: 0,    // In selectedCurrency
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
    },
  });

  const onSubmit = async (data: TransferFormData) => { // data amounts are in selectedCurrency
    if (!mounted) return;
    
    // addTransfer expects amount in selectedCurrency
    const success = await addTransfer({
        ...data,
        fee: data.fee || 0, 
    });

    if (success) {
      form.reset({
        fromPaymentMethodId: '',
        toPaymentMethodId: '',
        amount: 0,
        fee: 0,
        date: format(new Date(), 'yyyy-MM-dd'),
        description: '',
      });
    }
  };
  
  const formDisabled = !mounted || paymentMethods.length < 2;
  let disabledMessage = "";
  if (paymentMethods.length < 2 && mounted) {
    disabledMessage = "You need at least two payment methods to make a transfer.";
  }


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="fromPaymentMethodId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>From Account</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value}
                disabled={!mounted || paymentMethods.length === 0}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={!mounted ? "Loading..." : "Select source account"} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {paymentMethods.map((pm) => (
                    <SelectItem key={`from-${pm.id}`} value={pm.id}>
                      {/* pm.currentBalance is in USD, format it */}
                      {pm.name} ({formatCurrency(pm.currentBalance)})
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
          name="toPaymentMethodId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>To Account</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value}
                disabled={!mounted || paymentMethods.length === 0}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={!mounted ? "Loading..." : "Select destination account"} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {paymentMethods
                    .filter(pm => pm.id !== form.watch('fromPaymentMethodId')) 
                    .map((pm) => (
                    <SelectItem key={`to-${pm.id}`} value={pm.id}>
                      {/* pm.currentBalance is in USD, format it */}
                      {pm.name} ({formatCurrency(pm.currentBalance)})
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
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount to Transfer ({selectedCurrency.symbol})</FormLabel>
              <FormControl>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  {...field} 
                  value={field.value === 0 ? '' : String(field.value)}
                  onChange={e => field.onChange(parseFloat(e.target.value) || 0)} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="fee"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Transfer Fee ({selectedCurrency.symbol}) (Optional)</FormLabel>
              <FormControl>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  {...field} 
                  value={field.value === 0 ? '' : String(field.value)}
                  onChange={e => field.onChange(parseFloat(e.target.value) || 0)} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Date of Transfer</FormLabel>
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
                  placeholder="e.g., Monthly credit card payment" 
                  {...field} 
                  value={field.value ?? ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        {disabledMessage && mounted && (
            <p className="text-sm text-destructive text-center px-2 py-1 bg-destructive/10 rounded-md">
              {disabledMessage}
            </p>
        )}

        <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" disabled={formDisabled}>
          <Send className="mr-2 h-4 w-4" />
          Complete Transfer
        </Button>
      </form>
    </Form>
  );
}
