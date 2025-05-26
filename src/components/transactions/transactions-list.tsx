
"use client";
import React, { useState, useEffect } from 'react';
import type { Transaction } from '@/lib/types';
import { TransactionListItem } from './transaction-list-item';
import { ScrollArea } from '@/components/ui/scroll-area';

interface TransactionsListProps {
  transactions: Transaction[];
  onEditTransaction: (transaction: Transaction) => void;
}

export function TransactionsList({ transactions, onEditTransaction }: TransactionsListProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    // Render a consistent placeholder on the server and during initial client hydration
    // This could be a loading spinner or a minimal version of the ScrollArea if needed
    // For simplicity, a loading message is often sufficient.
    return <p className="text-center text-muted-foreground mt-8">Loading transactions...</p>;
  }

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
