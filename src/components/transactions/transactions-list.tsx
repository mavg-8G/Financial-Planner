
"use client";
import React, { useState, useEffect } from 'react';
import type { Transaction } from '@/lib/types';
import { TransactionListItem } from './transaction-list-item';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLanguage } from '@/contexts/language-provider';

interface TransactionsListProps {
  transactions: Transaction[];
  onEditTransaction: (transaction: Transaction) => void;
}

export function TransactionsList({ transactions, onEditTransaction }: TransactionsListProps) {
  const [mounted, setMounted] = useState(false);
  const { getUIText } = useLanguage();

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadingText = getUIText({ en: "Loading transactions...", es: "Cargando transacciones..." });
  const noTransactionsText = getUIText({ en: "No transactions yet.", es: "Aún no hay transacciones." });

  if (!mounted) {
    return <p className="text-center text-muted-foreground mt-8">{loadingText}</p>;
  }

  if (transactions.length === 0) {
    return <p className="text-center text-muted-foreground mt-8">{noTransactionsText}</p>;
  }

  return (
    <ScrollArea className="h-[calc(100vh-280px)] sm:h-[calc(100vh-240px)]">
      <div className="space-y-3 pr-4">
        {transactions.map((transaction) => (
          <TransactionListItem 
            key={transaction.id} 
            transaction={transaction}
            onEdit={onEditTransaction}
          />
        ))}
      </div>
    </ScrollArea>
  );
}
