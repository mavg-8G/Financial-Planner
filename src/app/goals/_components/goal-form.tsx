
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
import { Textarea } from '@/components/ui/textarea';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useToast } from '@/hooks/use-toast';
import type { Goal } from '@/lib/types';
import { GoalSchema } from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { useGoals } from '@/contexts/goal-provider';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { commonTranslations } from '@/lib/localization-utils';

interface GoalFormProps {
  mode: 'add' | 'edit';
  goalToEdit?: Goal | null;
  onFormSubmitSuccess?: () => void;
}

type GoalFormData = z.infer<typeof GoalSchema>;

export function GoalForm({ mode, goalToEdit, onFormSubmitSuccess }: GoalFormProps) {
  const { addGoal, editGoal } = useGoals();
  const { toast } = useToast();
  const { convertFromUSD, selectedCurrency } = useCurrency();
  const { getUIText } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const form = useForm<GoalFormData>({
    resolver: zodResolver(GoalSchema),
    defaultValues: { // Initialize with default values
      name: '',
      targetAmount: 0,
      targetDate: format(new Date(), 'yyyy-MM-dd'),
      description: '',
    }
  });

  useEffect(() => {
    if (mode === 'edit' && goalToEdit) {
      const displayTargetAmount = convertFromUSD(goalToEdit.targetAmount, selectedCurrency.code);
      form.reset({
        name: goalToEdit.name,
        targetAmount: displayTargetAmount,
        targetDate: format(new Date(goalToEdit.targetDate), 'yyyy-MM-dd'),
        description: goalToEdit.description || '',
      });
    } else {
      form.reset({ // This will still apply if mode switches back to 'add' or for explicit reset
        name: '',
        targetAmount: 0,
        targetDate: format(new Date(), 'yyyy-MM-dd'),
        description: '',
      });
    }
  }, [mode, goalToEdit, form.reset, convertFromUSD, selectedCurrency.code]);

  const onSubmit = (data: GoalFormData) => {
    if (!mounted) return;

    const goalDataPayload = {
      name: data.name,
      targetAmount: Number(data.targetAmount), // Handled by provider for currency conversion
      targetDate: data.targetDate, // Use data.targetDate directly, as form.reset sets it in yyyy-MM-dd
      description: data.description,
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
        form.reset({ // Reset to initial defaults for 'add' mode
          name: '',
          targetAmount: 0,
          targetDate: format(new Date(), 'yyyy-MM-dd'),
          description: '',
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


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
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
                  // If defaultValues are set in useForm, field.value should not be undefined.
                  // This logic handles showing placeholder for 0 in add mode.
                  value={field.value === 0 && mode === 'add' ? '' : String(field.value)}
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
                    // You might want to disable past dates for targetDate
                    // disabled={(date) => date < new Date() || date < new Date("1900-01-01")} 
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
                  value={field.value ?? ''} // Ensures value is always a string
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

