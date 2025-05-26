
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import type { Transaction, TransactionType } from '@/lib/types';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { formatISO, startOfDay, endOfDay } from 'date-fns';
import { usePaymentMethods } from './payment-method-provider'; // Import usePaymentMethods

interface TransactionsContextType {
  transactions: Transaction[];
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  getFilteredTransactions: (filters: { type?: TransactionType; startDate?: Date; endDate?: Date, category?: string, paymentMethodId?: string }) => Transaction[];
}

const TransactionsContext = createContext<TransactionsContextType | undefined>(undefined);

export const TransactionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(LOCAL_STORAGE_KEYS.TRANSACTIONS, []);
  const { adjustPaymentMethodBalance } = usePaymentMethods(); // Get the balance adjustment function

  const addTransaction = useCallback((transactionData: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...transactionData,
      id: crypto.randomUUID(),
      date: formatISO(new Date(transactionData.date), { representation: 'date' }),
    };
    setTransactions(prev => [...prev, newTransaction]);
    
    // Adjust payment method balance
    if (newTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        newTransaction.paymentMethodId, 
        newTransaction.amount, 
        newTransaction.type === 'income' ? 'add' : 'subtract'
      );
    }
  }, [setTransactions, adjustPaymentMethodBalance]);

  const deleteTransaction = useCallback((id: string) => {
    const transactionToDelete = transactions.find(t => t.id === id);
    if (transactionToDelete) {
      setTransactions(prev => prev.filter(t => t.id !== id));
      // Revert payment method balance
      if (transactionToDelete.paymentMethodId) {
        adjustPaymentMethodBalance(
          transactionToDelete.paymentMethodId,
          transactionToDelete.amount,
          transactionToDelete.type === 'income' ? 'subtract' : 'add' // Opposite for deletion
        );
      }
    }
  }, [transactions, setTransactions, adjustPaymentMethodBalance]);
  
  const getFilteredTransactions = useCallback((filters: { type?: TransactionType; startDate?: Date; endDate?: Date, category?: string, paymentMethodId?: string }) => {
    return transactions
      .filter(t => {
        let matches = true;
        if (filters.type && t.type !== filters.type) {
          matches = false;
        }
        
        const transactionDate = startOfDay(new Date(t.date));

        if (filters.startDate) {
          const filterStartDate = startOfDay(filters.startDate);
          if (transactionDate < filterStartDate) {
            matches = false;
          }
        }
        if (filters.endDate) {
          const filterEndDate = endOfDay(filters.endDate); 
          if (transactionDate > filterEndDate) {
            matches = false;
          }
        }
        if(filters.category && t.category !== filters.category){
          matches = false;
        }
        if(filters.paymentMethodId && t.paymentMethodId !== filters.paymentMethodId){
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
