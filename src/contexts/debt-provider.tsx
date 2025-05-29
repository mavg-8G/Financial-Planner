
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import type { Debt, DebtType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from './currency-provider';
import { useLanguage } from './language-provider';

interface DebtContextType {
  debts: Debt[];
  addDebt: (debtDataInSelectedCurrency: Omit<Debt, 'id'>) => boolean;
  editDebt: (id: string, updatedDebtDataInSelectedCurrency: Omit<Debt, 'id'>) => boolean;
  deleteDebt: (id: string) => void;
  getDebtById: (id: string) => Debt | undefined;
  // In the future: recordPayment, adjustDebtBalance, etc.
}

const DebtContext = createContext<DebtContextType | undefined>(undefined);

export const DebtProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { selectedCurrency, convertToUSD } = useCurrency();
  const { getUIText } = useLanguage();
  const [debts, setDebts] = useLocalStorage<Debt[]>(LOCAL_STORAGE_KEYS.DEBTS_AND_LOANS, []);

  const addDebt = useCallback((debtDataInSelectedCurrency: Omit<Debt, 'id'>): boolean => {
    const { name, type, totalAmount, currentBalance, interestRate, minimumPayment, dueDate, statementClosingDate, paymentDueDateOffsetDays, linkedAccountId } = debtDataInSelectedCurrency;

    if (!name.trim()) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Debt name cannot be empty.', es: 'El nombre de la deuda no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    if (debts.some(d => d.name.toLowerCase() === name.trim().toLowerCase())) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `A debt named "${name.trim()}" already exists.`, es: `Ya existe una deuda con el nombre "${name.trim()}".` }), variant: 'destructive' });
      return false;
    }

    const totalAmountUSD = convertToUSD(Number(totalAmount), selectedCurrency.code);
    const currentBalanceUSD = convertToUSD(Number(currentBalance), selectedCurrency.code);
    const minimumPaymentUSD = minimumPayment ? convertToUSD(Number(minimumPayment), selectedCurrency.code) : undefined;

    const newDebt: Debt = {
      id: crypto.randomUUID(),
      name: name.trim(),
      type,
      totalAmount: totalAmountUSD,
      currentBalance: currentBalanceUSD,
      interestRate: interestRate ? Number(interestRate) : undefined,
      minimumPayment: minimumPaymentUSD,
      dueDate: dueDate || undefined,
      statementClosingDate: type === 'Credit Card' ? statementClosingDate : undefined,
      paymentDueDateOffsetDays: type === 'Credit Card' ? paymentDueDateOffsetDays : undefined,
      linkedAccountId: linkedAccountId || undefined,
    };
    setDebts(prev => [...prev, newDebt].sort((a, b) => a.name.localeCompare(b.name)));
    toast({ title: getUIText({ en: 'Debt Added', es: 'Deuda Añadida' }), description: getUIText({ en: `Debt "${newDebt.name}" has been successfully added.`, es: `La deuda "${newDebt.name}" ha sido añadida exitosamente.` }) });
    return true;
  }, [debts, setDebts, toast, convertToUSD, selectedCurrency.code, getUIText]);

  const editDebt = useCallback((id: string, updatedDebtDataInSelectedCurrency: Omit<Debt, 'id'>): boolean => {
    const existingDebt = debts.find(d => d.id === id);
    if (!existingDebt) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Debt not found.', es: 'Deuda no encontrada.' }), variant: 'destructive' });
      return false;
    }

    const { name, type, totalAmount, currentBalance, interestRate, minimumPayment, dueDate, statementClosingDate, paymentDueDateOffsetDays, linkedAccountId } = updatedDebtDataInSelectedCurrency;
    const trimmedNewName = name.trim();

    if (!trimmedNewName) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Debt name cannot be empty.', es: 'El nombre de la deuda no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    if (debts.some(d => d.id !== id && d.name.toLowerCase() === trimmedNewName.toLowerCase())) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `Another debt with the name "${trimmedNewName}" already exists.`, es: `Ya existe otra deuda con el nombre "${trimmedNewName}".` }), variant: 'destructive' });
      return false;
    }
    
    const totalAmountUSD = convertToUSD(Number(totalAmount), selectedCurrency.code);
    const currentBalanceUSD = convertToUSD(Number(currentBalance), selectedCurrency.code);
    const minimumPaymentUSD = minimumPayment ? convertToUSD(Number(minimumPayment), selectedCurrency.code) : undefined;

    setDebts(prev =>
      prev.map(d =>
        d.id === id
          ? {
              ...d,
              name: trimmedNewName,
              type,
              totalAmount: totalAmountUSD,
              currentBalance: currentBalanceUSD,
              interestRate: interestRate ? Number(interestRate) : undefined,
              minimumPayment: minimumPaymentUSD,
              dueDate: dueDate || undefined,
              statementClosingDate: type === 'Credit Card' ? statementClosingDate : undefined,
              paymentDueDateOffsetDays: type === 'Credit Card' ? paymentDueDateOffsetDays : undefined,
              linkedAccountId: linkedAccountId || undefined,
            }
          : d
      ).sort((a, b) => a.name.localeCompare(b.name))
    );
    toast({ title: getUIText({ en: 'Debt Updated', es: 'Deuda Actualizada' }), description: getUIText({ en: `Debt "${trimmedNewName}" has been successfully updated.`, es: `La deuda "${trimmedNewName}" ha sido actualizada exitosamente.` }) });
    return true;
  }, [debts, setDebts, toast, convertToUSD, selectedCurrency.code, getUIText]);

  const deleteDebt = useCallback((id: string) => {
    const debtToDelete = debts.find(d => d.id === id);
    if (!debtToDelete) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Debt not found.', es: 'Deuda no encontrada.' }), variant: 'destructive' });
      return;
    }
    setDebts(prev => prev.filter(d => d.id !== id));
    toast({ title: getUIText({ en: 'Debt Deleted', es: 'Deuda Eliminada' }), description: getUIText({ en: `Debt "${debtToDelete.name}" has been deleted.`, es: `La deuda "${debtToDelete.name}" ha sido eliminada.` }) });
  }, [debts, setDebts, toast, getUIText]);

  const getDebtById = useCallback((id: string) => {
    return debts.find(d => d.id === id);
  }, [debts]);

  const contextValue = useMemo(() => ({
    debts,
    addDebt,
    editDebt,
    deleteDebt,
    getDebtById,
  }), [debts, addDebt, editDebt, deleteDebt, getDebtById]);

  return <DebtContext.Provider value={contextValue}>{children}</DebtContext.Provider>;
};

export const useDebts = () => {
  const context = useContext(DebtContext);
  if (context === undefined) {
    throw new Error('useDebts must be used within a DebtProvider');
  }
  return context;
};
