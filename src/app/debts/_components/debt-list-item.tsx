
"use client";
import type React from 'react';
import { useState } from 'react'; 
import { format, parseISO, addDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { ListOrdered, Pencil, Trash2, CalendarDays, Landmark, Percent, ReceiptText, Briefcase, CreditCard, WalletIcon, HelpCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
} from "@/components/ui/alert-dialog";
import type { Debt, DebtType } from '@/lib/types';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { useDebts } from '@/contexts/debt-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { commonTranslations } from '@/lib/localization-utils';

interface DebtListItemProps {
  debt: Debt;
  onEdit: (debt: Debt) => void;
}

const getDebtTypeIcon = (type: DebtType) => {
  switch (type) {
    case 'Loan': return <Briefcase className="h-4 w-4 mr-1.5" />;
    case 'Credit Card': return <CreditCard className="h-4 w-4 mr-1.5" />;
    case 'Installment': return <ReceiptText className="h-4 w-4 mr-1.5" />;
    case 'Other': return <HelpCircle className="h-4 w-4 mr-1.5" />;
    default: return <WalletIcon className="h-4 w-4 mr-1.5" />;
  }
};

const getTranslatedDebtType = (type: DebtType, lang: 'en' | 'es'): string => {
  const translations: Record<DebtType, Record<'en' | 'es', string>> = {
    'Loan': { en: 'Loan', es: 'Préstamo' },
    'Credit Card': { en: 'Credit Card', es: 'Tarjeta de Crédito' },
    'Installment': { en: 'Installment', es: 'Cuota' },
    'Other': { en: 'Other', es: 'Otro' },
  };
  return translations[type]?.[lang] || translations[type]?.['en'] || type;
};


export function DebtListItem({ debt, onEdit }: DebtListItemProps) {
  const { formatCurrency } = useCurrency();
  const { getUIText, selectedLanguage } = useLanguage();
  const { deleteDebt } = useDebts();
  const { getPaymentMethodName } = usePaymentMethods(); 

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const formattedDueDate = debt.dueDate ? format(parseISO(debt.dueDate), 'PPP', { locale: selectedLanguage === 'es' ? es : undefined }) : null;
  const linkedAccountName = debt.linkedAccountId ? getPaymentMethodName(debt.linkedAccountId) : null;

  const handleDeleteConfirmed = () => {
    deleteDebt(debt.id);
    setIsDeleteDialogOpen(false);
  };
  
  const DebtIcon = getDebtTypeIcon(debt.type);

  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg flex items-center">
            <ListOrdered className="h-5 w-5 mr-2 text-primary" />
            {debt.name}
          </CardTitle>
          <Badge variant="secondary" className="capitalize flex items-center">
            {DebtIcon}
            {getTranslatedDebtType(debt.type, selectedLanguage)}
          </Badge>
        </div>
        {debt.interestRate !== undefined && (
          <CardDescription className="text-xs pt-1 flex items-center">
            <Percent className="h-3 w-3 mr-1 text-muted-foreground/80" /> 
            {getUIText({en: 'Interest Rate:', es: 'Tasa de Interés:'})} {debt.interestRate.toFixed(2)}%
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex-grow space-y-3">
        <div>
          <div className="flex justify-between items-baseline text-sm mb-1">
            <span className="text-muted-foreground">{getUIText({ en: "Current Balance:", es: "Saldo Actual:" })}</span>
            <span className="font-semibold text-destructive">{formatCurrency(debt.currentBalance)}</span>
          </div>
          <div className="flex justify-between items-baseline text-sm">
            <span className="text-muted-foreground">{getUIText({ en: "Total Amount:", es: "Monto Total:" })}</span>
            <span className="font-semibold">{formatCurrency(debt.totalAmount)}</span>
          </div>
        </div>
        
        {debt.minimumPayment !== undefined && (
          <p className="text-xs text-muted-foreground">
            {getUIText({ en: "Min. Payment:", es: "Pago Mín.:" })} {formatCurrency(debt.minimumPayment)}
          </p>
        )}
        {formattedDueDate && (
          <p className="text-xs text-muted-foreground flex items-center">
            <CalendarDays className="h-3 w-3 mr-1" /> {getUIText({ en: "Next Due:", es: "Próx. Venc.:" })} {formattedDueDate}
          </p>
        )}
        
        {debt.type === 'Credit Card' && (
          <div className="text-xs text-muted-foreground pt-2 border-t mt-2 space-y-0.5">
            {debt.statementClosingDate && (
              <p>{getUIText({en: "Closes Day:", es: "Día de Corte:"})} {debt.statementClosingDate}</p>
            )}
            {debt.paymentDueDateOffsetDays !== undefined && (
               <p>{getUIText({en: "Payment Due:", es: "Pago Vence:"})} {debt.paymentDueDateOffsetDays} {getUIText({en: 'days after closing', es: 'días tras corte'})}</p>
            )}
          </div>
        )}

         {linkedAccountName && (
          <div className="text-xs text-muted-foreground pt-2 border-t mt-2">
            <div className="flex items-center">
              <Landmark className="h-3 w-3 mr-1.5 text-muted-foreground/80" />
              <span>{getUIText({ en: "Linked Account:", es: "Cuenta Vinculada:" })} {linkedAccountName}</span>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="border-t pt-4 mt-auto">
        <div className="flex w-full justify-end gap-2">
          <Button variant="ghost" size="icon" onClick={() => onEdit(debt)} aria-label={`${getUIText(commonTranslations.edit)} ${debt.name}`}>
            <Pencil className="h-4 w-4" />
          </Button>
          <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive/90"
                aria-label={`${getUIText(commonTranslations.delete)} ${debt.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{getUIText(commonTranslations.areYouSure)}</AlertDialogTitle>
                <AlertDialogDescription>
                  {getUIText({ en: `This action will permanently delete the debt record for "${debt.name}". This cannot be undone.`, es: `Esta acción eliminará permanentemente el registro de deuda para "${debt.name}". Esto no se puede deshacer.` })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{getUIText(commonTranslations.cancel)}</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteConfirmed} className="bg-destructive hover:bg-destructive/90">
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
