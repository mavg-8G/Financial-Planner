
"use client";
import type React from 'react';
import { format } from 'date-fns';
import { ArrowRightLeft, Landmark, CreditCard, DollarSign, Wallet as WalletIcon, Target } from 'lucide-react';
import type { Transfer, PaymentMethod, Goal } from '@/lib/types'; // Added Goal
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { useGoals } from '@/contexts/goal-provider'; // Added useGoals
import { GOAL_ID_PREFIX } from '@/lib/constants'; // Added GOAL_ID_PREFIX

interface TransferListItemProps {
  transfer: Transfer;
}

const DestinationIcon = ({ type, isGoal }: { type: PaymentMethod['type'] | undefined, isGoal?: boolean }) => {
  if (isGoal) return <Target className="h-4 w-4 text-purple-500" />;
  if (!type) return <WalletIcon className="h-4 w-4 text-muted-foreground" />;
  switch (type) {
    case 'Bank Account': return <Landmark className="h-4 w-4 text-blue-500" />;
    case 'Credit Card': return <CreditCard className="h-4 w-4 text-orange-500" />;
    case 'Cash': return <DollarSign className="h-4 w-4 text-green-500" />;
    default: return <WalletIcon className="h-4 w-4 text-gray-500" />;
  }
};


export function TransferListItem({ transfer }: TransferListItemProps) {
  const { getPaymentMethodById } = usePaymentMethods();
  const { getGoalById } = useGoals(); // Get useGoals
  const { formatCurrency } = useCurrency();
  const { getUIText } = useLanguage();

  const fromAccount = getPaymentMethodById(transfer.fromPaymentMethodId);
  
  let toName = getUIText({ en: 'N/A', es: 'N/D' });
  let toType: PaymentMethod['type'] | undefined = undefined;
  let isGoalDestination = false;

  if (transfer.toPaymentMethodId.startsWith(GOAL_ID_PREFIX)) {
    const goalId = transfer.toPaymentMethodId.substring(GOAL_ID_PREFIX.length);
    const goal = getGoalById(goalId);
    if (goal) {
      toName = `${goal.name} (${getUIText({en: "Goal", es: "Meta"})})`;
      isGoalDestination = true;
    }
  } else {
    const toAccount = getPaymentMethodById(transfer.toPaymentMethodId);
    if (toAccount) {
      toName = toAccount.name;
      toType = toAccount.type;
    }
  }

  const formattedDate = format(new Date(transfer.date), 'MMM dd, yyyy');
  const notAvailableText = getUIText({ en: 'N/A', es: 'N/D' });

  return (
    <Card className="mb-4 shadow-md hover:shadow-lg transition-shadow duration-200">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg flex items-center">
              <ArrowRightLeft className="h-5 w-5 mr-2 text-primary" />
              {getUIText({ en: "Transfer:", es: "Transferencia:" })} {formatCurrency(transfer.amount)} 
            </CardTitle>
            <CardDescription className="text-xs">
              {formattedDate}
              {transfer.fee > 0 && <span className="ml-2 text-destructive/80">({getUIText({ en: "Fee:", es: "Comisión:" })} {formatCurrency(transfer.fee)})</span>}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">{getUIText({ en: "From:", es: "Desde:" })}</span>
            <div className="flex items-center gap-2">
              <DestinationIcon type={fromAccount?.type} />
              <span>{fromAccount ? fromAccount.name : notAvailableText}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">{getUIText({ en: "To:", es: "Hacia:" })}</span>
             <div className="flex items-center gap-2">
              <DestinationIcon type={toType} isGoal={isGoalDestination} />
              <span>{toName}</span>
            </div>
          </div>
          {transfer.description && (
            <div className="pt-1">
              <p className="text-xs text-muted-foreground italic">
                "{transfer.description}"
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
