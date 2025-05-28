
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, DEFAULT_PAYMENT_METHODS, type PaymentMethodType } from '@/lib/constants';
import type { PaymentMethod } from '@/lib/types'; 
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from './currency-provider'; 
import { useLanguage } from './language-provider'; // Import useLanguage

interface PaymentMethodContextType {
  paymentMethods: PaymentMethod[];
  addPaymentMethod: (name: string, type: PaymentMethodType, initialBalanceInSelectedCurrency: number) => boolean;
  renamePaymentMethod: (id: string, newName: string, newType: PaymentMethodType) => boolean;
  deletePaymentMethod: (id: string) => void;
  getPaymentMethodById: (id: string) => PaymentMethod | undefined;
  adjustPaymentMethodBalance: (paymentMethodId: string, amountInUSD: number, adjustmentType: 'add' | 'subtract') => void;
  getPaymentMethodName: (id: string) => string;
  replaceAllPaymentMethods: (newMethods: PaymentMethod[]) => void;
  resetAllPaymentMethodsToDefaults: () => void;
}

const PaymentMethodContext = createContext<PaymentMethodContextType | undefined>(undefined);

export const PaymentMethodProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { selectedCurrency, convertToUSD } = useCurrency(); 
  const { getUIText } = useLanguage(); // Use language context
  
  const [paymentMethods, setPaymentMethods] = useLocalStorage<PaymentMethod[]>(
    LOCAL_STORAGE_KEYS.PAYMENT_METHODS,
    DEFAULT_PAYMENT_METHODS.map(pm => ({...pm})) 
  );

  const addPaymentMethod = useCallback((name: string, type: PaymentMethodType, initialBalanceInSelectedCurrency: number): boolean => {
    if (!name.trim()) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Balance account name cannot be empty.', es: 'El nombre de la cuenta de saldo no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    const normalizedNewName = name.trim().toLowerCase();
    if (paymentMethods.some(pm => pm.name.toLowerCase() === normalizedNewName)) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `Balance account "${name.trim()}" already exists.`, es: `La cuenta de saldo "${name.trim()}" ya existe.` }), variant: 'destructive' });
      return false;
    }

    const initialBalanceInUSD = convertToUSD(Number(initialBalanceInSelectedCurrency), selectedCurrency.code);

    const newPaymentMethod: PaymentMethod = {
      id: crypto.randomUUID(),
      name: name.trim(),
      type,
      initialBalance: initialBalanceInUSD, 
      currentBalance: initialBalanceInUSD, 
    };
    setPaymentMethods(prev => [...prev, newPaymentMethod].sort((a,b) => a.name.localeCompare(b.name)));
    toast({ title: getUIText({ en: 'Success', es: 'Éxito' }), description: getUIText({ en: `Balance account "${name.trim()}" added.`, es: `Cuenta de saldo "${name.trim()}" añadida.` }) });
    return true;
  }, [paymentMethods, setPaymentMethods, toast, convertToUSD, selectedCurrency.code, getUIText]);

  const renamePaymentMethod = useCallback((id: string, newName: string, newType: PaymentMethodType): boolean => {
    const trimmedNewName = newName.trim();
    if (!trimmedNewName) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'New balance account name cannot be empty.', es: 'El nuevo nombre de la cuenta de saldo no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    
    const existingMethod = paymentMethods.find(pm => pm.id === id);
    if (!existingMethod) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Balance account not found.', es: 'Cuenta de saldo no encontrada.' }), variant: 'destructive' });
      return false;
    }

    if (paymentMethods.some(pm => pm.id !== id && pm.name.toLowerCase() === trimmedNewName.toLowerCase())) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `Balance account name "${trimmedNewName}" already exists.`, es: `El nombre de la cuenta de saldo "${trimmedNewName}" ya existe.` }), variant: 'destructive' });
      return false;
    }

    setPaymentMethods(prev =>
      prev.map(pm =>
        pm.id === id ? { ...pm, name: trimmedNewName, type: newType } : pm
      ).sort((a,b) => a.name.localeCompare(b.name))
    );
    toast({ title: getUIText({ en: 'Success', es: 'Éxito' }), description: getUIText({ en: `Balance account "${existingMethod.name}" updated to "${trimmedNewName}".`, es: `Cuenta de saldo "${existingMethod.name}" actualizada a "${trimmedNewName}".` }) });
    return true;
  }, [paymentMethods, setPaymentMethods, toast, getUIText]);
  
  const deletePaymentMethod = useCallback((id: string) => {
    const methodToDelete = paymentMethods.find(pm => pm.id === id);
    if (!methodToDelete) {
         toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Balance account not found for deletion.', es: 'Cuenta de saldo no encontrada para eliminar.' }), variant: 'destructive' });
         return;
    }
    setPaymentMethods(prev => prev.filter(pm => pm.id !== id));
    toast({ 
        title: getUIText({ en: 'Balance Account Deleted', es: 'Cuenta de Saldo Eliminada' }), 
        description: getUIText({ en: `"${methodToDelete.name}" was deleted. Existing transactions linked to it are not changed.`, es: `"${methodToDelete.name}" fue eliminada. Las transacciones existentes vinculadas a ella no se cambian.` }),
        variant: 'default'
    });
  }, [paymentMethods, setPaymentMethods, toast, getUIText]);

  const getPaymentMethodById = useCallback((id: string) => {
    return paymentMethods.find(pm => pm.id === id);
  }, [paymentMethods]);
  
  const getPaymentMethodName = useCallback((id: string) => {
    const method = paymentMethods.find(pm => pm.id === id);
    return method ? method.name : getUIText({ en: 'N/A', es: 'N/D' });
  }, [paymentMethods, getUIText]);

  const adjustPaymentMethodBalance = useCallback((paymentMethodId: string, amountInUSD: number, adjustmentType: 'add' | 'subtract') => {
    setPaymentMethods(prevMethods =>
      prevMethods.map(pm => {
        if (pm.id === paymentMethodId) {
          const newBalanceInUSD = adjustmentType === 'add' 
            ? pm.currentBalance + amountInUSD 
            : pm.currentBalance - amountInUSD;
          return { ...pm, currentBalance: newBalanceInUSD }; 
        }
        return pm;
      })
    );
  }, [setPaymentMethods]);

  const replaceAllPaymentMethods = useCallback((newMethods: PaymentMethod[]) => {
    setPaymentMethods(newMethods.sort((a,b) => a.name.localeCompare(b.name)));
    toast({ title: getUIText({ en: 'Balance Accounts Imported', es: 'Cuentas de Saldo Importadas' }), description: getUIText({ en: 'All balance accounts have been replaced.', es: 'Todas las cuentas de saldo han sido reemplazadas.' }) });
  }, [setPaymentMethods, toast, getUIText]);

  const resetAllPaymentMethodsToDefaults = useCallback(() => {
    setPaymentMethods(DEFAULT_PAYMENT_METHODS.map(pm => ({...pm})).sort((a,b) => a.name.localeCompare(b.name)));
    toast({ title: getUIText({ en: 'Balance Accounts Reset', es: 'Cuentas de Saldo Restablecidas' }), description: getUIText({ en: 'All balance accounts have been reset to defaults.', es: 'Todas las cuentas de saldo han sido restablecidas a los valores predeterminados.' }) });
  }, [setPaymentMethods, toast, getUIText]);

  const contextValue = useMemo(() => ({
    paymentMethods,
    addPaymentMethod,
    renamePaymentMethod,
    deletePaymentMethod,
    getPaymentMethodById,
    adjustPaymentMethodBalance,
    getPaymentMethodName,
    replaceAllPaymentMethods,
    resetAllPaymentMethodsToDefaults,
  }), [paymentMethods, addPaymentMethod, renamePaymentMethod, deletePaymentMethod, getPaymentMethodById, adjustPaymentMethodBalance, getPaymentMethodName, replaceAllPaymentMethods, resetAllPaymentMethodsToDefaults]);

  return <PaymentMethodContext.Provider value={contextValue}>{children}</PaymentMethodContext.Provider>;
};

export const usePaymentMethods = () => {
  const context = useContext(PaymentMethodContext);
  if (context === undefined) {
    throw new Error('usePaymentMethods must be used within a PaymentMethodProvider');
  }
  return context;
};
