
"use client";
import type React from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Transaction } from '@/lib/types';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { ArrowDownCircle, ArrowUpCircle, Wallet } from 'lucide-react';

interface RecentTransactionsProps {
  transactions: Transaction[];
  title?: string; // This title prop is actually overridden by getUIText below
  maxItems?: number;
}

export function RecentTransactions({ transactions, title: unusedTitle, maxItems = 5 }: RecentTransactionsProps) {
  const { getPaymentMethodName } = usePaymentMethods();
  const { formatCurrency } = useCurrency();
  const { getUIText } = useLanguage();
  const displayedTransactions = transactions.slice(0, maxItems);

  const cardTitle = getUIText({ en: "Recent Transactions", es: "Transacciones Recientes" });

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="text-xl">{cardTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        {displayedTransactions.length === 0 ? (
          <p className="text-muted-foreground">{getUIText({ en: "No transactions to display.", es: "No hay transacciones para mostrar." })}</p>
        ) : (
          <ScrollArea className="h-[240px] sm:h-[300px] pr-3">
            <div className="space-y-3">
              {displayedTransactions.map((t) => {
                const paymentMethodName = getPaymentMethodName(t.paymentMethodId);
                const amountColor = t.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
                const Icon = t.type === 'income' ? ArrowUpCircle : ArrowDownCircle;
                
                return (
                  <div key={t.id} className="flex items-start gap-3 p-3 border rounded-lg shadow-sm hover:shadow-md transition-shadow duration-150 bg-card">
                    <Icon className={`h-6 w-6 mt-0.5 flex-shrink-0 ${t.type === 'income' ? 'text-green-500' : 'text-red-500'}`} />
                    <div className="flex-1 space-y-0.5 min-w-0">
                      <div className="flex justify-between items-baseline">
                        <p className="text-sm font-medium leading-none truncate pr-2">{t.category}</p>
                        <p className={`text-sm font-semibold whitespace-nowrap ${amountColor}`}>
                          {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline text-xs text-muted-foreground">
                          <p>{format(new Date(t.date), 'MMM dd, yyyy')}</p>
                          {paymentMethodName !== getUIText({ en: 'N/A', es: 'N/D' }) && (
                             <div className="flex items-center gap-1 whitespace-nowrap mt-0.5 sm:mt-0">
                               <Wallet className="h-3 w-3" />
                               <span>{paymentMethodName}</span>
                             </div>
                          )}
                      </div>
                      {t.description && (
                        <p className="text-xs text-muted-foreground pt-0.5 truncate">
                          {t.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
