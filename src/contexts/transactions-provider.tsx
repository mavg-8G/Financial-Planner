"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import type { Transaction, TransactionType } from '@/lib/types';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { formatISO, startOfDay, endOfDay } from 'date-fns';

interface TransactionsContextType {
  transactions: Transaction[];
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  getFilteredTransactions: (filters: { type?: TransactionType; startDate?: Date; endDate?: Date, category?: string }) => Transaction[];
}

const TransactionsContext = createContext<TransactionsContextType | undefined>(undefined);

export const TransactionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(LOCAL_STORAGE_KEYS.TRANSACTIONS, []);

  const addTransaction = useCallback((transactionData: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...transactionData,
      id: crypto.randomUUID(),
      date: formatISO(new Date(transactionData.date), { representation: 'date' }), // Store date as YYYY-MM-DD
    };
    setTransactions(prev => [...prev, newTransaction]);
  }, [setTransactions]);

  const deleteTransaction = useCallback((id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  }, [setTransactions]);
  
  const getFilteredTransactions = useCallback((filters: { type?: TransactionType; startDate?: Date; endDate?: Date, category?: string }) => {
    return transactions
      .filter(t => {
        let matches = true;
        if (filters.type && t.type !== filters.type) {
          matches = false;
        }
        
        const transactionDate = startOfDay(new Date(t.date)); // Compare dates by ignoring time part

        if (filters.startDate) {
          const filterStartDate = startOfDay(filters.startDate);
          if (transactionDate < filterStartDate) {
            matches = false;
          }
        }
        if (filters.endDate) {
          const filterEndDate = endOfDay(filters.endDate); // Use endOfDay to include transactions on the endDate
          if (transactionDate > filterEndDate) {
            matches = false;
          }
        }
        if(filters.category && t.category !== filters.category){
          matches = false;
        }
        return matches;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions]);
  
  const contextValue = useMemo(() => ({
    transactions,
    addTransaction,
    deleteTransaction,
    getFilteredTransactions,
  }), [transactions, addTransaction, deleteTransaction, getFilteredTransactions]);

  return <TransactionsContext.Provider value={contextValue}>{children}</TransactionsContext.Provider>;
};

export const useTransactions = () => {
  const context = useContext(TransactionsContext);
  if (context === undefined) {
    throw new Error('useTransactions must be used within a TransactionsProvider');
  }
  return context;
};
