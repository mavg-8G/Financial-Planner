
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, GOAL_ID_PREFIX } from '@/lib/constants';
import type { Transfer } from '@/lib/types';
import { useTransactions } from '@/contexts/transactions-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCategories } from '@/contexts/category-provider';
import { useCurrency } from './currency-provider'; 
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from './language-provider';
import { formatISO } from 'date-fns';
import { useGoals } from './goal-provider'; // Import useGoals

interface TransferContextType {
  transfers: Transfer[]; 
  addTransfer: (transferDataInSelectedCurrency: Omit<Transfer, 'id' | 'fee'> & { fee?: number }) => Promise<boolean>;
  getTransfers: () => Transfer[];
  replaceAllTransfers: (newTransfers: Transfer[]) => void;
  deleteAllTransfers: () => void;
}

const TransferContext = createContext<TransferContextType | undefined>(undefined);

export const TransferProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transfers, setTransfers] = useLocalStorage<Transfer[]>(LOCAL_STORAGE_KEYS.TRANSFERS, []);
  const { addTransaction } = useTransactions();
  const { getPaymentMethodById } = usePaymentMethods();
  const { incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory } = useCategories();
  const { convertToUSD, selectedCurrency, formatCurrency } = useCurrency(); 
  const { toast } = useToast();
  const { getUIText } = useLanguage();
  const { getGoalById, contributeToGoal } = useGoals(); // Get goal functions

  const ensureCategoryExists = useCallback(async (categoryName: string, type: 'income' | 'expense') => {
    const checkCategories = type === 'income' ? incomeCategories : expenseCategories;
    if (!checkCategories.find(c => c.toLowerCase() === categoryName.toLowerCase())) {
      if (type === 'income') {
        addIncomeCategory(categoryName);
      } else {
        addExpenseCategory(categoryName);
      }
      // Wait for state update to propagate if needed, though direct calls might be okay
      // if category provider updates synchronously for the purpose of finding it next.
      await new Promise(resolve => setTimeout(resolve, 50)); 
    }
  }, [incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory]);


  const addTransfer = useCallback(async (transferDataInSelectedCurrency: Omit<Transfer, 'id' | 'fee'> & { fee?: number }): Promise<boolean> => {
    const { fromPaymentMethodId, toPaymentMethodId, date, description } = transferDataInSelectedCurrency;
    const amountInSelectedCurrency = transferDataInSelectedCurrency.amount;
    const feeInSelectedCurrency = transferDataInSelectedCurrency.fee || 0;

    const fromAccount = getPaymentMethodById(fromPaymentMethodId);
    if (!fromAccount) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Invalid source account.', es: 'Cuenta de origen inválida.' }), variant: 'destructive' });
      return false;
    }

    const amountInUSD = convertToUSD(amountInSelectedCurrency, selectedCurrency.code);
    const feeInUSD = convertToUSD(feeInSelectedCurrency, selectedCurrency.code);

    try {
      if (toPaymentMethodId.startsWith(GOAL_ID_PREFIX)) {
        // Transfer to a Goal
        const goalId = toPaymentMethodId.substring(GOAL_ID_PREFIX.length);
        const goal = getGoalById(goalId);
        if (!goal) {
          toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Destination goal not found.', es: 'Meta de destino no encontrada.' }), variant: 'destructive' });
          return false;
        }
        
        const savingsCategory = goal.savingsCategoryId || getUIText({en: 'Savings for Goal', es: 'Ahorro para Meta'});
        await ensureCategoryExists(savingsCategory, 'expense');

        addTransaction({
          type: 'expense',
          amount: amountInSelectedCurrency, 
          category: savingsCategory,
          date: date,
          description: `${getUIText({ en: 'Contribution to goal:', es: 'Contribución a meta:' })} ${goal.name}${description ? ` - ${description}` : ''}`,
          paymentMethodId: fromPaymentMethodId,
        });

        if (feeInSelectedCurrency > 0) {
          await ensureCategoryExists(getUIText({en: 'Transfer Fee', es: 'Comisión por Transferencia'}), 'expense');
          addTransaction({
            type: 'expense',
            amount: feeInSelectedCurrency,
            category: getUIText({en: 'Transfer Fee', es: 'Comisión por Transferencia'}),
            date: date,
            description: `${getUIText({ en: 'Fee for transfer to goal:', es: 'Comisión por transferencia a meta:' })} ${goal.name}${description ? ` - ${description}` : ''}`,
            paymentMethodId: fromPaymentMethodId,
          });
        }
        
        contributeToGoal(goalId, amountInUSD); // This updates goal.currentAmount

        // Save the transfer record
        const newTransfer: Transfer = {
          id: crypto.randomUUID(),
          fromPaymentMethodId,
          toPaymentMethodId, // Stores prefixed goal ID like "goal__XYZ"
          amount: amountInUSD, 
          fee: feeInUSD,       
          date: formatISO(new Date(date), { representation: 'date' }),
          description,
        };
        setTransfers(prev => [...prev, newTransfer].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        toast({ title: getUIText({ en: 'Funds Contributed to Goal', es: 'Fondos Contribuidos a Meta' }), description: `${formatCurrency(amountInUSD)} ${getUIText({en: 'transferred to', es: 'transferidos a'})} "${goal.name}".` });

      } else {
        // Transfer between Balance Accounts (existing logic)
        const toAccount = getPaymentMethodById(toPaymentMethodId);
        if (!toAccount) {
          toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Invalid destination account.', es: 'Cuenta de destino inválida.' }), variant: 'destructive' });
          return false;
        }
         if (fromPaymentMethodId === toPaymentMethodId) {
          toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Source and destination accounts cannot be the same.', es: 'Las cuentas de origen y destino no pueden ser la misma.' }), variant: 'destructive' });
          return false;
        }

        await ensureCategoryExists(getUIText({en: 'Internal Transfer Out', es: 'Transferencia Interna Salida'}), 'expense');
        await ensureCategoryExists(getUIText({en: 'Internal Transfer In', es: 'Transferencia Interna Entrada'}), 'income');
        if (feeInSelectedCurrency > 0) {
          await ensureCategoryExists(getUIText({en: 'Transfer Fee', es: 'Comisión por Transferencia'}), 'expense');
        }
        
        addTransaction({
          type: 'expense',
          amount: amountInSelectedCurrency, 
          category: getUIText({en: 'Internal Transfer Out', es: 'Transferencia Interna Salida'}),
          date: date,
          description: `${getUIText({ en: 'Transfer to', es: 'Transferencia a' })} ${toAccount.name}${description ? ` - ${description}` : ''}`,
          paymentMethodId: fromPaymentMethodId,
        });

        addTransaction({
          type: 'income',
          amount: amountInSelectedCurrency, 
          category: getUIText({en: 'Internal Transfer In', es: 'Transferencia Interna Entrada'}),
          date: date,
          description: `${getUIText({ en: 'Transfer from', es: 'Transferencia de' })} ${fromAccount.name}${description ? ` - ${description}` : ''}`,
          paymentMethodId: toPaymentMethodId,
        });

        if (feeInSelectedCurrency > 0) {
          addTransaction({
            type: 'expense',
            amount: feeInSelectedCurrency, 
            category: getUIText({en: 'Transfer Fee', es: 'Comisión por Transferencia'}),
            date: date,
            description: `${getUIText({ en: 'Fee for transfer to', es: 'Comisión por transferencia a' })} ${toAccount.name}${description ? ` - ${description}` : ''}`,
            paymentMethodId: fromPaymentMethodId,
          });
        }

        const newTransfer: Transfer = {
          id: crypto.randomUUID(),
          fromPaymentMethodId,
          toPaymentMethodId,
          amount: amountInUSD, 
          fee: feeInUSD,       
          date: formatISO(new Date(date), { representation: 'date' }),
          description,
        };
        setTransfers(prev => [...prev, newTransfer].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        toast({ title: getUIText({ en: 'Transfer Successful', es: 'Transferencia Exitosa' }), description: `${getUIText({en: 'Moved', es: 'Movido'})} ${formatCurrency(amountInUSD)} ${getUIText({en: 'from', es: 'de'})} ${fromAccount.name} ${getUIText({en: 'to', es: 'a'})} ${toAccount.name}.` });
      }
      return true;
    } catch (error) {
      console.error("Error processing transfer:", error);
      toast({ title: getUIText({ en: 'Transfer Failed', es: 'Transferencia Fallida' }), description: getUIText({ en: 'Could not complete the transfer.', es: 'No se pudo completar la transferencia.' }), variant: 'destructive' });
      return false;
    }
  }, [addTransaction, getPaymentMethodById, setTransfers, toast, ensureCategoryExists, convertToUSD, selectedCurrency.code, getUIText, getGoalById, contributeToGoal, formatCurrency]);

  const getTransfers = useCallback(() => { 
    return transfers.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transfers]);

  const replaceAllTransfers = useCallback((newTransfers: Transfer[]) => {
    setTransfers(newTransfers.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    toast({ title: getUIText({ en: 'Transfers Imported', es: 'Transferencias Importadas' }), description: getUIText({ en: 'All transfers have been replaced.', es: 'Todas las transferencias han sido reemplazadas.' }) });
  }, [setTransfers, toast, getUIText]);

  const deleteAllTransfers = useCallback(() => {
    setTransfers([]);
    toast({ title: getUIText({ en: 'All Transfers Deleted', es: 'Todas las Transferencias Eliminadas' }), description: getUIText({ en: 'All transfer records have been cleared.', es: 'Todos los registros de transferencias han sido eliminados.' }) });
  }, [setTransfers, toast, getUIText]);

  const contextValue = useMemo(() => ({
    transfers,
    addTransfer,
    getTransfers,
    replaceAllTransfers,
    deleteAllTransfers,
  }), [transfers, addTransfer, getTransfers, replaceAllTransfers, deleteAllTransfers]);

  return <TransferContext.Provider value={contextValue}>{children}</TransferContext.Provider>;
};

export const useTransfers = () => {
  const context = useContext(TransferContext);
  if (context === undefined) {
    throw new Error('useTransfers must be used within a TransferProvider');
  }
  return context;
};
