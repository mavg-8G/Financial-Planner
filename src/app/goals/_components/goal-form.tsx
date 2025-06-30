
"use client";
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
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
import { useToast } from '@/hooks/use-toast';
import type { Goal } from '@/lib/types';
import { GoalSchema } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { useGoals } from '@/contexts/goal-provider';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCategories } from '@/contexts/category-provider';
import { commonTranslations } from '@/lib/localization-utils';

interface GoalFormProps {
  mode: 'add' | 'edit';
  goalToEdit?: Goal | null;
  onFormSubmitSuccess?: () => void;
}

type GoalFormData = z.infer<typeof GoalSchema>;

const INTERNAL_NONE_SELECT_VALUE = "__INTERNAL_NONE__";

export function GoalForm({ mode, goalToEdit, onFormSubmitSuccess }: GoalFormProps) {
  const { addGoal, editGoal } = useGoals();
  const { toast } = useToast();
  const { convertFromUSD, selectedCurrency } = useCurrency();
  const { getUIText, selectedLanguage } = useLanguage();
  const { paymentMethods } = usePaymentMethods();
  const { expenseCategories } = useCategories();
  const [mounted, setMounted] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const form = useForm<GoalFormData>({
    resolver: zodResolver(GoalSchema),
    defaultValues: {
      name: '',
      targetAmount: 0,
      targetDate: format(new Date(), 'yyyy-MM-dd'),
      description: '',
      linkedAccountId: '',
      savingsCategoryId: '',
    }
  });

  useEffect(() => {
    if (mode === 'edit' && goalToEdit) {
      const displayTargetAmount = convertFromUSD(goalToEdit.targetAmount, selectedCurrency.code);
      form.reset({
        name: goalToEdit.name,
        targetAmount: displayTargetAmount,
        targetDate: format(parse(goalToEdit.targetDate, 'yyyy-MM-dd', new Date()), 'yyyy-MM-dd'),
        description: goalToEdit.description || '',
        linkedAccountId: goalToEdit.linkedAccountId || '',
        savingsCategoryId: goalToEdit.savingsCategoryId || '',
      });
    } else {
      form.reset({
        name: '',
        targetAmount: 0,
        targetDate: format(new Date(), 'yyyy-MM-dd'),
        description: '',
        linkedAccountId: '',
        savingsCategoryId: '',
      });
    }
  }, [mode, goalToEdit, form.reset, convertFromUSD, selectedCurrency.code]);

  const onSubmit = (data: GoalFormData) => {
    if (!mounted) return;

    const goalDataPayload = {
      name: data.name,
      targetAmount: Number(data.targetAmount), 
      targetDate: data.targetDate, 
      description: data.description,
      linkedAccountId: data.linkedAccountId === INTERNAL_NONE_SELECT_VALUE ? undefined : data.linkedAccountId || undefined,
      savingsCategoryId: data.savingsCategoryId === INTERNAL_NONE_SELECT_VALUE ? undefined : data.savingsCategoryId || undefined,
    };

    let success = false;
    if (mode === 'edit' && goalToEdit) {
      success = editGoal(goalToEdit.id, goalDataPayload);
    } else {
      success = addGoal(goalDataPayload);
    }

    if (success) {
      toast({
        title: getUIText(commonTranslations.success),
        description: mode === 'add'
          ? getUIText({ en: `Goal "${data.name}" added.`, es: `Meta "${data.name}" añadida.` })
          : getUIText({ en: `Goal "${data.name}" updated.`, es: `Meta "${data.name}" actualizada.` }),
      });
      if (onFormSubmitSuccess) {
        onFormSubmitSuccess();
      }
      if (mode === 'add') {
        form.reset({
          name: '',
          targetAmount: 0,
          targetDate: format(new Date(), 'yyyy-MM-dd'),
          description: '',
          linkedAccountId: '',
          savingsCategoryId: '',
        });
      }
    }
  };

  const formDisabled = !mounted;

  const addGoalText = getUIText({ en: 'Add Goal', es: 'Añadir Meta' });
  const saveChangesText = getUIText({ en: 'Save Changes', es: 'Guardar Cambios' });

  const buttonText = mode === 'add' ? addGoalText : saveChangesText;
  const ButtonIcon = mode === 'add' ? PlusCircle : Save;

  const goalNameLabel = getUIText({ en: "Goal Name", es: "Nombre de la Meta" });
  const goalNamePlaceholder = getUIText({ en: "e.g., Vacation Fund, New Car", es: "Ej: Fondo de Vacaciones, Coche Nuevo" });
  const targetAmountLabel = getUIText({ en: "Target Amount", es: "Monto Objetivo" });
  const targetDateLabel = getUIText({ en: "Target Date", es: "Fecha Objetivo" });
  const pickDatePlaceholder = getUIText({ en: "Pick a date", es: "Elige una fecha" });
  const descriptionLabel = getUIText({ en: "Description (Optional)", es: "Descripción (Opcional)" });
  const descriptionPlaceholder = getUIText({ en: "e.g., Details about the trip or purchase", es: "Ej: Detalles sobre el viaje o la compra" });
  const linkedAccountLabel = getUIText({ en: "Linked Account (Optional)", es: "Cuenta Vinculada (Opcional)" });
  const selectAccountPlaceholder = getUIText({ en: "Select an account", es: "Selecciona una cuenta" });
  const noAccountsPlaceholder = getUIText({ en: "No balance accounts available", es: "No hay cuentas de saldo disponibles" });
  const savingsCategoryLabel = getUIText({ en: "Savings Category (Optional)", es: "Categoría de Ahorro (Opcional)" });
  const selectCategoryPlaceholder = getUIText({ en: "Select an expense category", es: "Selecciona una categoría de gasto" });
  const noCategoriesPlaceholder = getUIText({ en: "No expense categories available", es: "No hay categorías de gasto disponibles" });
  const noneOptionText = getUIText({en: "None", es: "Ninguna"});

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 p-1">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{goalNameLabel}</FormLabel>
              <FormControl>
                <Input placeholder={goalNamePlaceholder} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="targetAmount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{targetAmountLabel} ({selectedCurrency.symbol})</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  placeholder="0.00"
                  {...field}
                  value={field.value === undefined ? '' : (field.value === 0 && mode === 'add' ? '' : String(field.value))}
                  onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="targetDate"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>{targetDateLabel}</FormLabel>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline-solid"}
                      className={cn(
                        "w-full pl-3 text-left font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      {mounted && field.value ? (
                        format(parse(field.value, 'yyyy-MM-dd', new Date()), "PPP", { locale: selectedLanguage === 'es' ? es : undefined })
                      ) : mounted ? (
                        pickDatePlaceholder
                      ) : (
                        "Pick a date" 
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                    onSelect={(date) => {
                        field.onChange(date ? format(date, 'yyyy-MM-dd') : '');
                        setCalendarOpen(false);
                      }
                    }
                    initialFocus
                    locale={selectedLanguage === 'es' ? es : undefined}
                    disabled={(date) => date < new Date() && !isSameDay(date, new Date())}
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="linkedAccountId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{linkedAccountLabel}</FormLabel>
              <Select
                onValueChange={(value) => field.onChange(value === INTERNAL_NONE_SELECT_VALUE ? '' : value)}
                value={field.value === '' || field.value === undefined ? INTERNAL_NONE_SELECT_VALUE : field.value}
                disabled={!mounted || paymentMethods.length === 0}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={!mounted ? commonTranslations.loading[selectedLanguage] : (paymentMethods.length > 0 ? selectAccountPlaceholder : noAccountsPlaceholder) } />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={INTERNAL_NONE_SELECT_VALUE}>{noneOptionText}</SelectItem>
                  {paymentMethods.map((pm) => (
                    <SelectItem key={pm.id} value={pm.id}>
                      {pm.name}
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
          name="savingsCategoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{savingsCategoryLabel}</FormLabel>
              <Select
                onValueChange={(value) => field.onChange(value === INTERNAL_NONE_SELECT_VALUE ? '' : value)}
                value={field.value === '' || field.value === undefined ? INTERNAL_NONE_SELECT_VALUE : field.value}
                disabled={!mounted || expenseCategories.length === 0}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={!mounted ? commonTranslations.loading[selectedLanguage] : (expenseCategories.length > 0 ? selectCategoryPlaceholder : noCategoriesPlaceholder) } />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={INTERNAL_NONE_SELECT_VALUE}>{noneOptionText}</SelectItem>
                  {expenseCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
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
        <Button type="submit" className="w-full" disabled={formDisabled}>
          <ButtonIcon className="mr-2 h-4 w-4" />
          {buttonText}
        </Button>
      </form>
    </Form>
  );
}

function isSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
}

    