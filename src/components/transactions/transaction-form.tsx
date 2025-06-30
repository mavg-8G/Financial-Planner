
"use client";
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { format, parse } from 'date-fns'; // Added parse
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
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { commonTranslations } from '@/lib/localization-utils';
import { es } from 'date-fns/locale';

interface TransactionFormProps {
  type: TransactionType; 
  mode: 'add' | 'edit';
  transactionToEdit?: Transaction | null;
  onFormSubmitSuccess?: () => void;
}

type FormData = z.infer<typeof IncomeTransactionSchema> | z.infer<typeof ExpenseTransactionSchema>;

export function TransactionForm({ type, mode, transactionToEdit, onFormSubmitSuccess }: TransactionFormProps) {
  const { addTransaction, editTransaction } = useTransactions();
  const { incomeCategories, expenseCategories } = useCategories();
  const { paymentMethods } = usePaymentMethods();
  const { toast } = useToast();
  const { convertFromUSD, selectedCurrency } = useCurrency();
  const { getUIText, selectedLanguage } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentTransactionType = mode === 'edit' && transactionToEdit ? transactionToEdit.type : type;
  const schema = currentTransactionType === 'income' ? IncomeTransactionSchema : ExpenseTransactionSchema;
  const categories = currentTransactionType === 'income' ? incomeCategories : expenseCategories;

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { // Ensure all fields have initial defined values
      type: type,
      amount: 0,
      category: '', // Will be set in useEffect if categories exist
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
      paymentMethodId: '', // Will be set in useEffect if paymentMethods exist
    },
  });

  useEffect(() => {
    if (mode === 'edit' && transactionToEdit) {
      const displayAmount = convertFromUSD(transactionToEdit.amount, selectedCurrency.code);
      form.reset({
        type: transactionToEdit.type,
        amount: displayAmount,
        category: transactionToEdit.category,
        date: format(parse(transactionToEdit.date, 'yyyy-MM-dd', new Date()), 'yyyy-MM-dd'),
        description: transactionToEdit.description || '',
        paymentMethodId: transactionToEdit.paymentMethodId,
      });
    } else { 
      form.reset({
        type: type,
        amount: 0,
        category: categories.length > 0 ? categories[0] : '',
        date: format(new Date(), 'yyyy-MM-dd'),
        description: '',
        paymentMethodId: paymentMethods.length > 0 ? paymentMethods[0].id : '',
      });
    }
  }, [mode, transactionToEdit, form.reset, type, categories, paymentMethods, convertFromUSD, selectedCurrency.code]);

  const onSubmit = (data: FormData) => {
    if (!mounted) return;

    if (!data.category) {
        toast({
            title: getUIText(commonTranslations.error),
            description: getUIText({ en: "Category is required.", es: "La categoría es obligatoria." }),
            variant: "destructive",
        });
        return;
    }
    if (!data.paymentMethodId) {
        toast({
            title: getUIText(commonTranslations.error),
            description: getUIText({ en: "Balance Account is required.", es: "La cuenta de saldo es obligatoria." }),
            variant: "destructive",
        });
        return;
    }
    try {
      const transactionDataPayload = {
        type: data.type, 
        amount: Number(data.amount),
        category: data.category,
        date: data.date, 
        description: data.description,
        paymentMethodId: data.paymentMethodId,
      };

      const typeText = transactionDataPayload.type === 'income' ? getUIText({ en: 'Income', es: 'Ingreso' }) : getUIText({ en: 'Expense', es: 'Gasto' });

      if (mode === 'edit' && transactionToEdit) {
        editTransaction(transactionToEdit.id, transactionDataPayload as Omit<Transaction, 'id'>);
        toast({
          title: getUIText({ en: `${typeText} Updated`, es: `${typeText} Actualizado` }),
          description: `${data.category}: ${selectedCurrency.symbol}${Number(data.amount).toFixed(2)}`,
        });
      } else { 
        addTransaction(transactionDataPayload as Omit<Transaction, 'id'>);
        toast({
          title: getUIText({ en: `${typeText} Added`, es: `${typeText} Añadido` }),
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
        title: getUIText(commonTranslations.error),
        description: getUIText({ en: `Failed to ${mode === 'add' ? 'add' : 'update'} ${currentTransactionType}.`, es: `Falló al ${mode === 'add' ? 'añadir' : 'actualizar'} ${currentTransactionType === 'income' ? 'ingreso' : 'gasto'}.` }),
        variant: "destructive",
      });
    }
  };

  const disableFormDueToMissingData = !mounted || categories.length === 0 || paymentMethods.length === 0;
  let disabledMessage = "";
  if (mounted) {
    if (categories.length === 0 && paymentMethods.length === 0) {
      disabledMessage = getUIText({ en: "Please add categories and balance accounts.", es: "Por favor, añade categorías y cuentas de saldo." });
    } else if (categories.length === 0) {
      disabledMessage = getUIText({ en: "Please add categories in the 'Categories' section.", es: "Por favor, añade categorías en la sección 'Categorías'." });
    } else if (paymentMethods.length === 0) {
      disabledMessage = getUIText({ en: "Please add balance accounts in the 'Balance' section.", es: "Por favor, añade cuentas de saldo en la sección 'Cuentas'." });
    }
  }
  
  const formDisabled = !mounted || disableFormDueToMissingData;

  const addIncomeText = getUIText({ en: 'Add Income', es: 'Añadir Ingreso' });
  const addExpenseText = getUIText({ en: 'Add Expense', es: 'Añadir Gasto' });
  const saveChangesText = getUIText({ en: 'Save Changes', es: 'Guardar Cambios' });

  const buttonText = mode === 'add' 
    ? (currentTransactionType === 'income' ? addIncomeText : addExpenseText)
    : saveChangesText;
  const ButtonIcon = mode === 'add' ? PlusCircle : Save;

  const amountLabel = getUIText({ en: "Amount", es: "Monto" });
  const categoryLabel = getUIText({ en: "Category", es: "Categoría" });
  const balanceAccountLabel = getUIText({ en: "Balance Account", es: "Cuenta de Saldo" });
  const dateLabel = getUIText({ en: "Date", es: "Fecha" });
  const descriptionLabel = getUIText({ en: "Description (Optional)", es: "Descripción (Opcional)" });
  
  const loadingPlaceholder = getUIText(commonTranslations.loading);
  const selectCatPlaceholder = currentTransactionType === 'income' 
    ? getUIText({ en: "Select income category", es: "Seleccionar categoría de ingreso" }) 
    : getUIText({ en: "Select expense category", es: "Seleccionar categoría de gasto" });
  const noCatPlaceholder = currentTransactionType === 'income'
    ? getUIText({ en: "No income categories", es: "No hay categorías de ingreso" })
    : getUIText({ en: "No expense categories", es: "No hay categorías de gasto" });
  const selectAccPlaceholder = getUIText({ en: "Select balance account", es: "Seleccionar cuenta de saldo" });
  const noAccPlaceholder = getUIText({ en: "No balance accounts", es: "No hay cuentas de saldo" });
  const pickDatePlaceholder = getUIText({ en: "Pick a date", es: "Elige una fecha" });
  const descPlaceholder = getUIText({ en: "e.g., Groceries, Monthly Salary", es: "Ej: Comestibles, Salario Mensual" });


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
              <FormLabel>{categoryLabel}</FormLabel>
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
                          ? loadingPlaceholder
                          : (categories.length > 0 ? selectCatPlaceholder : noCatPlaceholder)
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
              <FormLabel>{balanceAccountLabel}</FormLabel>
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
                          ? loadingPlaceholder
                          : (paymentMethods.length > 0 ? selectAccPlaceholder : noAccPlaceholder)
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
                        format(parse(field.value, 'yyyy-MM-dd', new Date()), "PPP", {locale: selectedLanguage === 'es' ? es : undefined})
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
                    selected={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                    onSelect={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                    initialFocus
                    disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                    locale={selectedLanguage === 'es' ? es : undefined}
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
                  placeholder={descPlaceholder}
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
