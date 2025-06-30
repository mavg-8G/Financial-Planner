
"use client";
import React, { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { format, parse } from 'date-fns';
import { es } from 'date-fns/locale';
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
import type { Debt, DebtType } from '@/lib/types';
import { DebtSchema } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { DEBT_TYPES } from '@/lib/constants';
import { useDebts } from '@/contexts/debt-provider';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { commonTranslations } from '@/lib/localization-utils';

interface DebtFormProps {
  mode: 'add' | 'edit';
  debtToEdit?: Debt | null;
  onFormSubmitSuccess?: () => void;
}

type DebtFormData = z.infer<typeof DebtSchema>;

const INTERNAL_NONE_SELECT_VALUE = "__INTERNAL_NONE__";

export function DebtForm({ mode, debtToEdit, onFormSubmitSuccess }: DebtFormProps) {
  const { addDebt, editDebt } = useDebts();
  const { toast } = useToast();
  const { convertFromUSD, selectedCurrency } = useCurrency();
  const { getUIText, selectedLanguage } = useLanguage();
  const { paymentMethods } = usePaymentMethods();
  const [mounted, setMounted] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const form = useForm<DebtFormData>({
    resolver: zodResolver(DebtSchema),
    defaultValues: {
      name: '',
      type: DEBT_TYPES[0],
      totalAmount: 0,
      currentBalance: 0,
      interestRate: undefined,
      minimumPayment: undefined,
      dueDate: undefined,
      statementClosingDate: undefined,
      paymentDueDateOffsetDays: undefined,
      linkedAccountId: '',
    }
  });

  const debtType = form.watch('type');

  useEffect(() => {
    if (mode === 'edit' && debtToEdit && mounted) {
      form.reset({
        name: debtToEdit.name,
        type: debtToEdit.type,
        totalAmount: convertFromUSD(debtToEdit.totalAmount, selectedCurrency.code),
        currentBalance: convertFromUSD(debtToEdit.currentBalance, selectedCurrency.code),
        interestRate: debtToEdit.interestRate,
        minimumPayment: debtToEdit.minimumPayment ? convertFromUSD(debtToEdit.minimumPayment, selectedCurrency.code) : undefined,
        dueDate: debtToEdit.dueDate ? format(parse(debtToEdit.dueDate, 'yyyy-MM-dd', new Date()), 'yyyy-MM-dd') : undefined,
        statementClosingDate: debtToEdit.statementClosingDate,
        paymentDueDateOffsetDays: debtToEdit.paymentDueDateOffsetDays,
        linkedAccountId: debtToEdit.linkedAccountId || '',
      });
    } else if (mode === 'add' && mounted) {
       form.reset({ // Explicitly reset for add mode too
        name: '',
        type: DEBT_TYPES[0],
        totalAmount: 0,
        currentBalance: 0,
        interestRate: undefined,
        minimumPayment: undefined,
        dueDate: undefined,
        statementClosingDate: undefined,
        paymentDueDateOffsetDays: undefined,
        linkedAccountId: '',
      });
    }
  }, [mode, debtToEdit, form.reset, mounted, convertFromUSD, selectedCurrency.code]);


  const onSubmit = (data: DebtFormData) => {
    if (!mounted) return;

    const debtDataPayload = {
      ...data,
      linkedAccountId: data.linkedAccountId === INTERNAL_NONE_SELECT_VALUE ? undefined : data.linkedAccountId || undefined,
    };

    let success = false;
    if (mode === 'edit' && debtToEdit) {
      success = editDebt(debtToEdit.id, debtDataPayload);
    } else {
      success = addDebt(debtDataPayload);
    }

    if (success) {
      toast({
        title: getUIText(commonTranslations.success),
        description: mode === 'add'
          ? getUIText({ en: `Debt "${data.name}" added.`, es: `Deuda "${data.name}" añadida.` })
          : getUIText({ en: `Debt "${data.name}" updated.`, es: `Deuda "${data.name}" actualizada.` }),
      });
      if (onFormSubmitSuccess) {
        onFormSubmitSuccess();
      }
      if (mode === 'add') {
        form.reset(); // Reset to defaultValues defined in useForm
      }
    }
  };

  const formDisabled = !mounted;
  const buttonText = mode === 'add' ? getUIText({ en: 'Add Debt/Loan', es: 'Añadir Deuda/Préstamo' }) : getUIText(commonTranslations.save);
  const ButtonIcon = mode === 'add' ? PlusCircle : Save;

  const getTranslatedDebtType = (type: DebtType, lang: 'en' | 'es'): string => {
    const translations: Record<DebtType, Record<'en' | 'es', string>> = {
      'Loan': { en: 'Loan', es: 'Préstamo' },
      'Credit Card': { en: 'Credit Card', es: 'Tarjeta de Crédito' },
      'Installment': { en: 'Installment', es: 'Cuota' },
      'Other': { en: 'Other', es: 'Otro' },
    };
    return translations[type]?.[lang] || translations[type]?.['en'] || type;
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 p-1">
        <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem>
              <FormLabel>{getUIText({en: "Name", es: "Nombre"})}</FormLabel>
              <FormControl><Input placeholder={getUIText({en:"e.g., Mortgage, Visa Card", es:"Ej: Hipoteca, Tarjeta Visa"})}{...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField control={form.control} name="type" render={({ field }) => (
            <FormItem>
              <FormLabel>{getUIText({en: "Type", es: "Tipo"})}</FormLabel>
              <Select onValueChange={field.onChange} value={field.value} disabled={!mounted}>
                <FormControl><SelectTrigger><SelectValue placeholder={!mounted ? commonTranslations.loading[selectedLanguage] : getUIText({en:"Select type", es:"Seleccionar tipo"})} /></SelectTrigger></FormControl>
                <SelectContent>
                  {DEBT_TYPES.map(type => (
                    <SelectItem key={type} value={type}>{getTranslatedDebtType(type, selectedLanguage)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField control={form.control} name="totalAmount" render={({ field }) => (
            <FormItem>
              <FormLabel>{getUIText({en: "Total Amount / Credit Limit", es: "Monto Total / Límite de Crédito"})} ({selectedCurrency.symbol})</FormLabel>
              <FormControl><Input type="number" placeholder="0.00" {...field} value={field.value === 0 && mode === 'add' ? '' : String(field.value)} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
         <FormField control={form.control} name="currentBalance" render={({ field }) => (
            <FormItem>
              <FormLabel>{getUIText({en: "Current Balance Owed", es: "Saldo Actual Adeudado"})} ({selectedCurrency.symbol})</FormLabel>
              <FormControl><Input type="number" placeholder="0.00" {...field} value={field.value === 0 && mode === 'add' ? '' : String(field.value)} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
         <FormField control={form.control} name="interestRate" render={({ field }) => (
            <FormItem>
              <FormLabel>{getUIText({en: "Interest Rate (APR %)", es: "Tasa de Interés (TAE %)"})} ({getUIText({en:"Optional", es:"Opcional"})})</FormLabel>
              <FormControl><Input type="number" placeholder="e.g., 19.5" {...field} value={field.value === undefined ? '' : String(field.value)} onChange={e => field.onChange(e.target.value === '' ? undefined : parseFloat(e.target.value))} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField control={form.control} name="minimumPayment" render={({ field }) => (
            <FormItem>
              <FormLabel>{getUIText({en: "Minimum Payment", es: "Pago Mínimo"})} ({selectedCurrency.symbol}, {getUIText({en:"Optional", es:"Opcional"})})</FormLabel>
              <FormControl><Input type="number" placeholder="0.00" {...field} value={field.value === undefined ? '' : String(field.value)} onChange={e => field.onChange(e.target.value === '' ? undefined : parseFloat(e.target.value))} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {debtType === 'Credit Card' && (
          <>
            <FormField control={form.control} name="statementClosingDate" render={({ field }) => (
                <FormItem>
                  <FormLabel>{getUIText({en: "Statement Closing Day", es: "Día de Cierre de Estado de Cuenta"})} (1-31, {getUIText({en:"Optional", es:"Opcional"})})</FormLabel>
                  <FormControl><Input type="number" placeholder={getUIText({en:"e.g., 15", es:"Ej: 15"})} {...field} value={field.value === undefined ? '' : String(field.value)} onChange={e => field.onChange(e.target.value === '' ? undefined : parseInt(e.target.value))} min="1" max="31" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField control={form.control} name="paymentDueDateOffsetDays" render={({ field }) => (
                <FormItem>
                  <FormLabel>{getUIText({en: "Payment Due Date Offset (days after closing)", es: "Días para Vencimiento de Pago (tras cierre)"})} ({getUIText({en:"Optional", es:"Opcional"})})</FormLabel>
                  <FormControl><Input type="number" placeholder={getUIText({en:"e.g., 20", es:"Ej: 20"})} {...field} value={field.value === undefined ? '' : String(field.value)} onChange={e => field.onChange(e.target.value === '' ? undefined : parseInt(e.target.value))} min="0" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}

        {debtType !== 'Credit Card' && (
           <FormField control={form.control} name="dueDate" render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>{getUIText({en: "Next Due Date", es: "Próxima Fecha de Vencimiento"})} ({getUIText({en:"Optional", es:"Opcional"})})</FormLabel>
                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button variant={"outline-solid"} className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")} disabled={!mounted}>
                        {mounted && field.value ? (format(parse(field.value, 'yyyy-MM-dd', new Date()), "PPP", { locale: selectedLanguage === 'es' ? es : undefined })) : mounted ? (getUIText({en:"Pick a date", es:"Elige una fecha"})) : (commonTranslations.loading[selectedLanguage])}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined} onSelect={(date) => { field.onChange(date ? format(date, 'yyyy-MM-dd') : undefined); setCalendarOpen(false); }} initialFocus locale={selectedLanguage === 'es' ? es : undefined} />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        
        <FormField control={form.control} name="linkedAccountId" render={({ field }) => (
            <FormItem>
              <FormLabel>{getUIText({en: "Linked Balance Account", es: "Cuenta de Saldo Vinculada"})} ({getUIText({en:"Optional", es:"Opcional"})})</FormLabel>
              <Select onValueChange={(value) => field.onChange(value === INTERNAL_NONE_SELECT_VALUE ? '' : value)} value={field.value === '' || field.value === undefined ? INTERNAL_NONE_SELECT_VALUE : field.value} disabled={!mounted || paymentMethods.length === 0}>
                <FormControl><SelectTrigger><SelectValue placeholder={!mounted ? commonTranslations.loading[selectedLanguage] : (paymentMethods.length > 0 ? getUIText({en:"Select an account", es:"Selecciona una cuenta"}) : getUIText({en:"No balance accounts available", es:"No hay cuentas de saldo disponibles"})) } /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value={INTERNAL_NONE_SELECT_VALUE}>{getUIText({en:"None", es:"Ninguna"})}</SelectItem>
                  {paymentMethods.map((pm) => (<SelectItem key={pm.id} value={pm.id}>{pm.name}</SelectItem>))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={formDisabled}>
          <ButtonIcon className="mr-2 h-4 w-4" />
          {buttonText}
        </Button>
      </form>
    </Form>
  );
}
