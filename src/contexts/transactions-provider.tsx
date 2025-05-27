
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import type { Transaction, TransactionType } from '@/lib/types';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { formatISO, startOfDay, endOfDay } from 'date-fns';
import { usePaymentMethods } from './payment-method-provider';
import { useCurrency } from './currency-provider'; // Import useCurrency

interface TransactionsContextType {
  transactions: Transaction[]; 
  addTransaction: (transactionDataInSelectedCurrency: Omit<Transaction, 'id'>) => void;
  editTransaction: (id: string, updatedTransactionDataInSelectedCurrency: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  getFilteredTransactions: (filters: { type?: TransactionType; startDate?: Date; endDate?: Date, category?: string, paymentMethodId?: string }) => Transaction[];
}

const TransactionsContext = createContext<TransactionsContextType | undefined>(undefined);

export const TransactionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Transactions stored here will have their 'amount' in USD
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(LOCAL_STORAGE_KEYS.TRANSACTIONS, []);
  const { adjustPaymentMethodBalance } = usePaymentMethods(); 
  const { convertToUSD, selectedCurrency } = useCurrency();

  const addTransaction = useCallback((transactionDataInSelectedCurrency: Omit<Transaction, 'id'>) => {
    const amountInUSD = convertToUSD(transactionDataInSelectedCurrency.amount, selectedCurrency.code);
    
    const newTransaction: Transaction = {
      ...transactionDataInSelectedCurrency,
      id: crypto.randomUUID(),
      amount: amountInUSD, // Store amount in USD
      date: formatISO(new Date(transactionDataInSelectedCurrency.date), { representation: 'date' }),
    };
    setTransactions(prev => [...prev, newTransaction].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    
    if (newTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        newTransaction.paymentMethodId, 
        newTransaction.amount, // This is already in USD
        newTransaction.type === 'income' ? 'add' : 'subtract'
      );
    }
  }, [setTransactions, adjustPaymentMethodBalance, convertToUSD, selectedCurrency.code]);

  const editTransaction = useCallback((id: string, updatedTransactionDataInSelectedCurrency: Omit<Transaction, 'id'>) => {
    const originalTransaction = transactions.find(t => t.id === id);
    if (!originalTransaction) {
      console.error("Transaction to edit not found");
      return;
    }

    // Original transaction amount is already in USD
    if (originalTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        originalTransaction.paymentMethodId,
        originalTransaction.amount, // USD
        originalTransaction.type === 'income' ? 'subtract' : 'add' 
      );
    }

    const updatedAmountInUSD = convertToUSD(updatedTransactionDataInSelectedCurrency.amount, selectedCurrency.code);

    const fullyUpdatedTransaction: Transaction = {
      id,
      ...updatedTransactionDataInSelectedCurrency,
      amount: updatedAmountInUSD, // Store in USD
      date: formatISO(new Date(updatedTransactionDataInSelectedCurrency.date), { representation: 'date' }),
    };

    if (fullyUpdatedTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        fullyUpdatedTransaction.paymentMethodId,
        fullyUpdatedTransaction.amount, // USD
        fullyUpdatedTransaction.type === 'income' ? 'add' : 'subtract'
      );
    }
    
    setTransactions(prev =>
      prev.map(t => (t.id === id ? fullyUpdatedTransaction : t)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    );

  }, [transactions, setTransactions, adjustPaymentMethodBalance, convertToUSD, selectedCurrency.code]);

  const deleteTransaction = useCallback((id: string) => {
    const transactionToDelete = transactions.find(t => t.id === id);
    if (transactionToDelete) {
      setTransactions(prev => prev.filter(t => t.id !== id));
      if (transactionToDelete.paymentMethodId) {
        adjustPaymentMethodBalance(
          transactionToDelete.paymentMethodId,
          transactionToDelete.amount, // USD
          transactionToDelete.type === 'income' ? 'subtract' : 'add' 
        );
      }
    }
  }, [transactions, setTransactions, adjustPaymentMethodBalance]);
  
  // Returns transactions with amounts in USD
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
      });
  }, [transactions]);
  
  const contextValue = useMemo(() => ({
    transactions, 
    addTransaction,
    editTransaction,
    deleteTransaction,
    getFilteredTransactions,
  }), [transactions, addTransaction, editTransaction, deleteTransaction, getFilteredTransactions]);

  return <TransactionsContext.Provider value={contextValue}>{children}</TransactionsContext.Provider>;
};

export const useTransactions = () => {
  const context = useContext(TransactionsContext);
  if (context === undefined) {
    throw new Error('useTransactions must be used within a TransactionsProvider');
  }
  return context;
};
