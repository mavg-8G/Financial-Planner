
"use client";
import type React from 'react';
import { useState } from 'react'; 
import { format, differenceInDays, differenceInMonths, differenceInYears, parseISO, isPast, isEqual, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Target, Pencil, Trash2, CalendarDays, Landmark, Tag, Download, PlusSquare, CheckCircle, Archive } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import type { Goal } from '@/lib/types';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { useGoals } from '@/contexts/goal-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { commonTranslations } from '@/lib/localization-utils';
import { WithdrawGoalFundsForm } from './withdraw-goal-funds-form'; 
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';


interface GoalListItemProps {
  goal: Goal;
  onEdit: (goal: Goal) => void;
  // onAddFunds: (goal: Goal) => void; // No longer needed, funding via transfers
}

function formatTimeRemaining(targetDate: Date, lang: string, getUIText: Function): string {
  const now = new Date();
  const todayStart = startOfDay(now);
  const targetDateStart = startOfDay(targetDate);

  if (targetDateStart < todayStart) return getUIText({ en: "Past due", es: "Vencido" });
  if (isEqual(targetDateStart, todayStart)) return getUIText({ en: "Due today", es: "Vence hoy" });
  
  const years = differenceInYears(targetDate, now);
  const months = differenceInMonths(targetDate, now) % 12;
  
  let tempDate = new Date(now.getFullYear() + years, now.getMonth() + months, now.getDate());
  const days = differenceInDays(targetDate, tempDate);

  let parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? getUIText({en:'year',es:'año'}) : getUIText({en:'years',es:'años'})}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? getUIText({en:'month',es:'mes'}) : getUIText({en:'months',es:'meses'})}`);
  if (days > 0 && parts.length < 2 ) parts.push(`${days} ${days === 1 ? getUIText({en:'day',es:'día'}) : getUIText({en:'days',es:'días'})}`);
  
  if (parts.length === 0) return getUIText({ en: "Less than a day", es: "Menos de un día"});

  return parts.join(', ');
}


export function GoalListItem({ goal, onEdit }: GoalListItemProps) {
  const { formatCurrency } = useCurrency();
  const { getUIText, selectedLanguage } = useLanguage();
  const { archiveGoal } = useGoals();
  const { getPaymentMethodName } = usePaymentMethods(); 

  const [isWithdrawDialogOpen, setIsWithdrawDialogOpen] = useState(false);

  const targetDateObj = parseISO(goal.targetDate);
  const formattedTargetDate = format(targetDateObj, 'PPP', { locale: selectedLanguage === 'es' ? es : undefined });
  const progressPercentage = goal.targetAmount > 0 ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100) : (goal.targetAmount === 0 && goal.currentAmount > 0 ? 100 : 0);
  const timeRemaining = goal.status === 'active' ? formatTimeRemaining(targetDateObj, selectedLanguage, getUIText) : '';

  const linkedAccountName = goal.linkedAccountId ? getPaymentMethodName(goal.linkedAccountId) : null;

  const isGoalFunded = goal.currentAmount >= goal.targetAmount;
  const isDateReached = isPast(targetDateObj) || isEqual(startOfDay(targetDateObj), startOfDay(new Date()));
  const canWithdraw = goal.currentAmount > 0 && (isGoalFunded || isDateReached) && goal.status === 'active';

  const handleArchive = () => {
    archiveGoal(goal.id);
  };

  const handleWithdrawSuccess = () => {
    setIsWithdrawDialogOpen(false);
  };
  
  const withdrawButtonText = getUIText({ en: "Withdraw Funds", es: "Retirar Fondos"});
  const withdrawDialogTitle = getUIText({ en: "Withdraw Funds From Goal", es: "Retirar Fondos de Meta"});
  const withdrawDialogDesc = getUIText({ en: "Transfer the accumulated funds to one of your balance accounts.", es: "Transfiere los fondos acumulados a una de tus cuentas de saldo."});
  const archiveButtonText = getUIText({ en: "Archive Goal", es: "Archivar Meta"});
  const confirmArchiveAction = getUIText({ en: "Archive", es: "Archivar" });


  const getStatusBadge = () => {
    switch (goal.status) {
      case 'active':
        return isGoalFunded ? <Badge variant="default" className="bg-green-500 hover:bg-green-600 text-white">{getUIText({en: "Funded!", es: "¡Financiado!"})}</Badge> : null;
      case 'completed':
        return <Badge variant="secondary" className="bg-blue-500 hover:bg-blue-600 text-white">{getUIText({en: "Completed", es: "Completado"})}</Badge>;
      case 'archived':
        return <Badge variant="outline">{getUIText({en: "Archived", es: "Archivado"})}</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card className={cn("shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col", goal.status !== 'active' && "opacity-70 bg-muted/30")}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg flex items-center">
            <Target className="h-5 w-5 mr-2 text-primary" />
            {goal.name}
          </CardTitle>
          {getStatusBadge()}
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
          {goal.status === 'active' && <span>{timeRemaining}</span>}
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
      {goal.status === 'active' && (
        <CardFooter className="border-t pt-4 mt-auto">
          <div className="flex w-full justify-end gap-2 items-center">
            {canWithdraw && (
              <Dialog open={isWithdrawDialogOpen} onOpenChange={setIsWithdrawDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700 dark:text-green-400 dark:border-green-400 dark:hover:bg-green-900/50 dark:hover:text-green-300">
                    <Download className="h-4 w-4 mr-2" />
                    {withdrawButtonText}
                  </Button>
                </DialogTrigger>
                <DialogContent className="w-[90vw] max-w-sm sm:max-w-md md:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>{withdrawDialogTitle}</DialogTitle>
                    <DialogDescription>{withdrawDialogDesc}</DialogDescription>
                  </DialogHeader>
                  <ScrollArea className="max-h-[60vh] sm:max-h-[65vh] md:max-h-[70vh] pr-2">
                    <WithdrawGoalFundsForm goal={goal} onFormSubmitSuccess={handleWithdrawSuccess} />
                  </ScrollArea>
                </DialogContent>
              </Dialog>
            )}
            <Button variant="ghost" size="icon" onClick={() => onEdit(goal)} aria-label={`${getUIText(commonTranslations.edit)} ${goal.name}`}>
              <Pencil className="h-4 w-4" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-amber-600 hover:text-amber-700 dark:text-amber-500 dark:hover:text-amber-400" // Changed color
                  aria-label={`${archiveButtonText} ${goal.name}`}
                >
                  <Archive className="h-4 w-4" /> 
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{getUIText({ en: "Archive Goal?", es: "¿Archivar Meta?"})}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {getUIText({ en: `This will archive the goal "${goal.name}". You can view it later in the archived section.`, es: `Esto archivará la meta "${goal.name}". Podrás verla más tarde en la sección de archivadas.` })}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{getUIText(commonTranslations.cancel)}</AlertDialogCancel>
                  <AlertDialogAction onClick={handleArchive} className="bg-amber-500 hover:bg-amber-600 text-white">
                    {confirmArchiveAction}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

