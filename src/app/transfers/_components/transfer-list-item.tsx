
"use client";
import type React from 'react';
import { format } from 'date-fns';
import { ArrowRightLeft, Landmark, CreditCard, DollarSign, Wallet as WalletIcon } from 'lucide-react';
import type { Transfer, PaymentMethod } from '@/lib/types'; // Transfer amount & fee are in USD
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCurrency } from '@/contexts/currency-provider'; // Import useCurrency

interface TransferListItemProps {
  transfer: Transfer; // Transfer amount & fee are in USD
}

const PaymentMethodIcon = ({ type }: { type: PaymentMethod['type'] | undefined }) => {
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
  const { formatCurrency, selectedCurrency } = useCurrency(); // Get currency context

  const fromAccount = getPaymentMethodById(transfer.fromPaymentMethodId);
  const toAccount = getPaymentMethodById(transfer.toPaymentMethodId);

  const formattedDate = format(new Date(transfer.date), 'MMM dd, yyyy');

  return (
    <Card className="mb-4 shadow-md hover:shadow-lg transition-shadow duration-200">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg flex items-center">
              <ArrowRightLeft className="h-5 w-5 mr-2 text-primary" />
              {/* transfer.amount is in USD */}
              Transfer: {formatCurrency(transfer.amount)} 
            </CardTitle>
            <CardDescription className="text-xs">
              {formattedDate}
              {/* transfer.fee is in USD */}
              {transfer.fee > 0 && <span className="ml-2 text-destructive/80">(Fee: {formatCurrency(transfer.fee)})</span>}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">From:</span>
            <div className="flex items-center gap-2">
              <PaymentMethodIcon type={fromAccount?.type} />
              <span>{fromAccount ? fromAccount.name : 'N/A'}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">To:</span>
             <div className="flex items-center gap-2">
              <PaymentMethodIcon type={toAccount?.type} />
              <span>{toAccount ? toAccount.name : 'N/A'}</span>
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
