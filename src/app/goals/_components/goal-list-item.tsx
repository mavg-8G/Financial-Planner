
"use client";
import type React from 'react';
import { format, differenceInDays, differenceInMonths, differenceInYears } from 'date-fns';
import { es } from 'date-fns/locale';
import { Target, Pencil, Trash2, CalendarDays, Landmark, Tag } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { Goal } from '@/lib/types';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { useGoals } from '@/contexts/goal-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { commonTranslations } from '@/lib/localization-utils';

interface GoalListItemProps {
  goal: Goal;
  onEdit: (goal: Goal) => void;
}

function formatTimeRemaining(targetDate: Date, lang: string, getUIText: Function): string {
  const now = new Date();
  if (targetDate < now) return getUIText({ en: "Past due", es: "Vencido" });

  const years = differenceInYears(targetDate, now);
  const months = differenceInMonths(targetDate, now) % 12;
  const days = differenceInDays(targetDate, now) % ( (years > 0 || months > 0) ? 30 : 365 );

  let parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? getUIText({en:'year',es:'año'}) : getUIText({en:'years',es:'años'})}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? getUIText({en:'month',es:'mes'}) : getUIText({en:'months',es:'meses'})}`);
  if (days > 0 && years === 0) parts.push(`${days} ${days === 1 ? getUIText({en:'day',es:'día'}) : getUIText({en:'days',es:'días'})}`);
  if (parts.length === 0 && days <= 0) return getUIText({ en: "Today", es: "Hoy" });

  return parts.join(', ');
}


export function GoalListItem({ goal, onEdit }: GoalListItemProps) {
  const { formatCurrency } = useCurrency();
  const { getUIText, selectedLanguage } = useLanguage();
  const { deleteGoal } = useGoals();
  const { getPaymentMethodName } = usePaymentMethods(); 

  const formattedTargetDate = format(new Date(goal.targetDate), 'PPP', { locale: selectedLanguage === 'es' ? es : undefined });
  const progressPercentage = goal.targetAmount > 0 ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100) : 0;
  const timeRemaining = formatTimeRemaining(new Date(goal.targetDate), selectedLanguage, getUIText);

  const linkedAccountName = goal.linkedAccountId ? getPaymentMethodName(goal.linkedAccountId) : null;

  const handleDelete = () => {
    deleteGoal(goal.id);
  };

  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg flex items-center">
            <Target className="h-5 w-5 mr-2 text-primary" />
            {goal.name}
          </CardTitle>
        </div>
        {goal.description && (
          <CardDescription className="text-xs pt-1 italic">
            {goal.description}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex-grow space-y-3">
        <div>
          <div className="flex justify-between items-baseline text-sm mb-1">
            <span className="text-muted-foreground">{getUIText({ en: "Current:", es: "Actual:" })}</span>
            <span className="font-semibold">{formatCurrency(goal.currentAmount)}</span>
          </div>
          <div className="flex justify-between items-baseline text-sm">
            <span className="text-muted-foreground">{getUIText({ en: "Target:", es: "Objetivo:" })}</span>
            <span className="font-semibold text-primary">{formatCurrency(goal.targetAmount)}</span>
          </div>
        </div>
        <Progress value={progressPercentage} aria-label={`${getUIText({ en: 'Progress towards goal', es: 'Progreso hacia la meta' })} ${goal.name}, ${progressPercentage.toFixed(0)}%`} className="h-3" />
        <div className="text-xs text-muted-foreground flex items-center justify-between flex-wrap gap-y-1">
          <span className="flex items-center"><CalendarDays className="h-3 w-3 mr-1" />{formattedTargetDate}</span>
          <span>{timeRemaining}</span>
        </div>
         {(linkedAccountName || goal.savingsCategoryId) && (
          <div className="text-xs text-muted-foreground space-y-0.5 pt-2">
            {linkedAccountName && (
              <div className="flex items-center">
                <Landmark className="h-3 w-3 mr-1.5 text-muted-foreground/80" />
                <span>{getUIText({ en: "Linked Account:", es: "Cuenta Vinculada:" })} {linkedAccountName}</span>
              </div>
            )}
            {goal.savingsCategoryId && (
              <div className="flex items-center">
                <Tag className="h-3 w-3 mr-1.5 text-muted-foreground/80" />
                <span>{getUIText({ en: "Savings Category:", es: "Categoría de Ahorro:" })} {goal.savingsCategoryId}</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter className="border-t pt-4 mt-auto">
        <div className="flex w-full justify-end gap-2">
          {/* Add Funds button removed from here, funding is via Transfers page */}
          <Button variant="ghost" size="icon" onClick={() => onEdit(goal)} aria-label={`${getUIText(commonTranslations.edit)} ${goal.name}`}>
            <Pencil className="h-4 w-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive/90"
                aria-label={`${getUIText(commonTranslations.delete)} ${goal.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{getUIText(commonTranslations.areYouSure)}</AlertDialogTitle>
                <AlertDialogDescription>
                  {getUIText({ en: `This action will permanently delete the goal "${goal.name}".`, es: `Esta acción eliminará permanentemente la meta "${goal.name}".` })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{getUIText(commonTranslations.cancel)}</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                  {getUIText(commonTranslations.delete)}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardFooter>
    </Card>
  );
}
