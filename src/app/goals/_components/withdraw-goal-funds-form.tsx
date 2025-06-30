
"use client";
import React, { useEffect, useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarIcon, CheckCircle } from 'lucide-react';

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
import { Textarea } from '@/components/ui/textarea';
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
import type { Goal } from '@/lib/types';
import { WithdrawFromGoalSchema } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { useGoals } from '@/contexts/goal-provider';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { commonTranslations } from '@/lib/localization-utils';

interface WithdrawGoalFundsFormProps {
  goal: Goal;
  onFormSubmitSuccess: () => void;
}

type WithdrawFormData = z.infer<typeof WithdrawFromGoalSchema>;

export function WithdrawGoalFundsForm({ goal, onFormSubmitSuccess }: WithdrawGoalFundsFormProps) {
  const { withdrawFromGoal } = useGoals();
  const { selectedCurrency, formatCurrency, convertFromUSD } = useCurrency();
  const { getUIText, selectedLanguage } = useLanguage();
  const { paymentMethods } = usePaymentMethods();
  const [mounted, setMounted] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const form = useForm<WithdrawFormData>({
    resolver: zodResolver(WithdrawFromGoalSchema),
    defaultValues: {
      destinationAccountId: paymentMethods.length > 0 ? paymentMethods[0].id : '',
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
    },
  });
  
  const amountToWithdrawInSelectedCurrency = convertFromUSD(goal.currentAmount, selectedCurrency.code);

  const onSubmit: SubmitHandler<WithdrawFormData> = async (data) => {
    if (!mounted) return;

    const success = await withdrawFromGoal(goal.id, {
      ...data,
      // amountInSelectedCurrency is implicitly goal.currentAmount displayed, provider handles USD
    });

    if (success) {
      onFormSubmitSuccess();
    }
  };

  const formDisabled = !mounted || paymentMethods.length === 0;
  let disabledMessage = "";
  if (mounted && paymentMethods.length === 0) {
    disabledMessage = getUIText({ en: "You need at least one balance account to withdraw funds to.", es: "Necesitas al menos una cuenta de saldo para retirar los fondos." });
  }

  const amountToWithdrawLabel = getUIText({ en: "Amount to Withdraw", es: "Monto a Retirar" });
  const destinationAccountLabel = getUIText({ en: "Destination Account", es: "Cuenta de Destino" });
  const selectDestinationPlaceholder = getUIText({ en: "Select destination account", es: "Seleccionar cuenta de destino" });
  const dateLabel = getUIText({ en: "Date of Withdrawal", es: "Fecha de Retiro" });
  const pickDatePlaceholder = getUIText({ en: "Pick a date", es: "Elige una fecha" });
  const descriptionLabel = getUIText({ en: "Description (Optional)", es: "Descripción (Opcional)" });
  const descriptionPlaceholder = getUIText({ en: "e.g., Claimed funds for vacation", es: "Ej: Fondos reclamados para vacaciones" });
  const completeWithdrawalButtonText = getUIText({ en: "Complete Withdrawal", es: "Completar Retiro" });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 p-1">
        <FormItem>
          <FormLabel>{amountToWithdrawLabel}</FormLabel>
          <Input
            type="text"
            value={formatCurrency(goal.currentAmount)} // Displays amount in selected currency
            readOnly
            className="bg-muted/50 cursor-not-allowed"
          />
           <p className="text-xs text-muted-foreground">
            {getUIText({ en: `This is the total current amount in your goal "${goal.name}".`, es: `Este es el monto total actual en tu meta "${goal.name}".`})}
          </p>
        </FormItem>

        <FormField
          control={form.control}
          name="destinationAccountId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{destinationAccountLabel}</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value}
                disabled={!mounted || paymentMethods.length === 0}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={!mounted ? commonTranslations.loading[selectedLanguage] : selectDestinationPlaceholder} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {paymentMethods.map((pm) => (
                    <SelectItem key={pm.id} value={pm.id}>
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
          name="date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>{dateLabel}</FormLabel>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline-solid"}
                    className={cn(
                      "w-full pl-3 text-left font-normal",
                      !field.value && "text-muted-foreground"
                    )}
                  >
                    {mounted && field.value ? (
                      format(parseISO(field.value), "PPP", { locale: selectedLanguage === 'es' ? es : undefined })
                    ) : (
                      <span>{pickDatePlaceholder}</span>
                    )}
                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value ? parseISO(field.value) : undefined}
                    onSelect={(date) => {
                      field.onChange(date ? format(date, 'yyyy-MM-dd') : '');
                      setCalendarOpen(false);
                    }}
                    initialFocus
                    locale={selectedLanguage === 'es' ? es : undefined}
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
                <Textarea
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

        <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" disabled={formDisabled || goal.currentAmount <= 0}>
          <CheckCircle className="mr-2 h-4 w-4" />
          {completeWithdrawalButtonText}
        </Button>
      </form>
    </Form>
  );
}
