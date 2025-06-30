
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
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { TransferSchema } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useTransfers } from '@/contexts/transfer-provider';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { commonTranslations } from '@/lib/localization-utils';
import { useGoals } from '@/contexts/goal-provider';
import { GOAL_ID_PREFIX } from '@/lib/constants';

type TransferFormData = z.infer<typeof TransferSchema>;

export function TransferForm() {
  const { paymentMethods } = usePaymentMethods();
  const { getActiveGoals } = useGoals();
  const { addTransfer } = useTransfers();
  const { selectedCurrency, formatCurrency: displayCurrency } = useCurrency();
  const { getUIText } = useLanguage();
  const [mounted, setMounted] = useState(false);

  const goals = mounted ? getActiveGoals() : [];

  useEffect(() => {
    setMounted(true);
  }, []);

  const form = useForm<TransferFormData>({
    resolver: zodResolver(TransferSchema),
    defaultValues: {
      fromPaymentMethodId: '',
      toPaymentMethodId: '',
      amount: 0,
      fee: 0,
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
    },
  });

  const onSubmit = async (data: TransferFormData) => {
    if (!mounted) return;
    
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
  
  const formDisabled = !mounted || paymentMethods.length < 1; // Need at least one source account
  let disabledMessage = "";
  if (paymentMethods.length < 1 && mounted) {
    disabledMessage = getUIText({ en: "You need at least one balance account to make a transfer.", es: "Necesitas al menos una cuenta de saldo para realizar una transferencia." });
  } else if (paymentMethods.length === 0 && goals.length === 0 && mounted){
     disabledMessage = getUIText({ en: "You need at least one balance account or goal to select as a destination.", es: "Necesitas al menos una cuenta de saldo o una meta para seleccionar como destino." });
  }


  const fromAccountLabel = getUIText({ en: "From Account", es: "Desde Cuenta" });
  const toAccountLabel = getUIText({ en: "To (Account or Goal)", es: "Hacia (Cuenta o Meta)" });
  const selectSourcePlaceholder = getUIText({ en: "Select source account", es: "Seleccionar cuenta de origen" });
  const selectDestPlaceholder = getUIText({ en: "Select destination", es: "Seleccionar destino" });
  const amountLabel = getUIText({ en: "Amount to Transfer", es: "Monto a Transferir" });
  const feeLabel = getUIText({ en: "Transfer Fee (Optional)", es: "Comisión de Transferencia (Opcional)" });
  const dateLabel = getUIText({ en: "Date of Transfer", es: "Fecha de Transferencia" });
  const pickDatePlaceholder = getUIText({ en: "Pick a date", es: "Elige una fecha" });
  const descriptionLabel = getUIText({ en: "Description (Optional)", es: "Descripción (Opcional)" });
  const descriptionPlaceholder = getUIText({ en: "e.g., Monthly credit card payment, Contribution to Vacation Fund", es: "Ej: Pago mensual tarjeta de crédito, Contribución al Fondo de Vacaciones" });
  const completeTransferButtonText = getUIText({ en: "Complete Transfer", es: "Completar Transferencia" });
  const balanceAccountsGroupLabel = getUIText({en: "Balance Accounts", es: "Cuentas de Saldo"});
  const financialGoalsGroupLabel = getUIText({en: "Financial Goals", es: "Metas Financieras"});


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="fromPaymentMethodId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{fromAccountLabel}</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value}
                disabled={!mounted || paymentMethods.length === 0}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={!mounted ? getUIText(commonTranslations.loading) : selectSourcePlaceholder} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {paymentMethods.map((pm) => (
                    <SelectItem key={`from-${pm.id}`} value={pm.id}>
                      {pm.name} ({displayCurrency(pm.currentBalance)})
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
              <FormLabel>{toAccountLabel}</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value}
                disabled={!mounted || (paymentMethods.length === 0 && goals.length === 0)}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={!mounted ? getUIText(commonTranslations.loading) : selectDestPlaceholder} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {paymentMethods.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>{balanceAccountsGroupLabel}</SelectLabel>
                      {paymentMethods
                        .filter(pm => pm.id !== form.watch('fromPaymentMethodId')) 
                        .map((pm) => (
                        <SelectItem key={`to-pm-${pm.id}`} value={pm.id}>
                          {pm.name} ({displayCurrency(pm.currentBalance)})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                  {goals.length > 0 && (
                    <SelectGroup>
                       <SelectLabel>{financialGoalsGroupLabel}</SelectLabel>
                       {goals.map((goal) => (
                         <SelectItem key={`to-goal-${goal.id}`} value={`${GOAL_ID_PREFIX}${goal.id}`}>
                           {goal.name} ({getUIText({en: "Goal", es: "Meta"})})
                         </SelectItem>
                       ))}
                    </SelectGroup>
                  )}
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
              <FormLabel>{amountLabel} ({selectedCurrency.symbol})</FormLabel>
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
              <FormLabel>{feeLabel} ({selectedCurrency.symbol})</FormLabel>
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
              <FormLabel>{dateLabel}</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline-solid"}
                      className={cn(
                        "w-full pl-3 text-left font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                      disabled={!mounted}
                    >
                      {field.value && mounted ? (
                        format(new Date(field.value), "PPP")
                      ) : (
                        <span>{pickDatePlaceholder}</span>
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
              <FormLabel>{descriptionLabel}</FormLabel>
              <FormControl>
                <Input 
                  placeholder={descriptionPlaceholder}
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
          {completeTransferButtonText}
        </Button>
      </form>
    </Form>
  );
}

