
"use client";
import type React from 'react';
import type { Transaction } from '@/lib/types';
import { TransactionListItem } from './transaction-list-item';
import { ScrollArea } from '@/components/ui/scroll-area';

interface TransactionsListProps {
  transactions: Transaction[];
  onEditTransaction: (transaction: Transaction) => void; // Added prop to handle edit
}

export function TransactionsList({ transactions, onEditTransaction }: TransactionsListProps) {
  if (transactions.length === 0) {
    return <p className="text-center text-muted-foreground mt-8">No transactions yet.</p>;
  }

  return (
    <ScrollArea className="h-[calc(100vh-280px)] sm:h-[calc(100vh-240px)]"> {/* Adjust height as needed */}
      <div className="space-y-3 pr-4">
        {transactions.map((transaction) => (
          <TransactionListItem 
            key={transaction.id} 
            transaction={transaction}
            onEdit={onEditTransaction} // Pass the handler down
          />
        ))}
      </div>
    </ScrollArea>
  );
}
