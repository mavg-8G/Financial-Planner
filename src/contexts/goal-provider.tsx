
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, DEFAULT_INCOME_CATEGORIES, DEFAULT_EXPENSE_CATEGORIES } from '@/lib/constants'; // Added DEFAULT_EXPENSE_CATEGORIES
import type { Goal } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from './currency-provider';
import { useLanguage } from './language-provider';
import { formatISO, parseISO } from 'date-fns';
import { useTransactions } from './transactions-provider';
import { useCategories } from './category-provider';

interface GoalContextType {
  goals: Goal[];
  addGoal: (goalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount'>) => boolean;
  editGoal: (id: string, updatedGoalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount'>) => boolean;
  deleteGoal: (id: string) => void;
  getGoalById: (id: string) => Goal | undefined;
  contributeToGoal: (goalId: string, amountInUSD: number) => boolean;
  withdrawFromGoal: (
    goalId: string, 
    details: { 
      destinationAccountId: string; 
      date: string; 
      description?: string;
    }
  ) => Promise<boolean>;
}

const GoalContext = createContext<GoalContextType | undefined>(undefined);

export const GoalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { selectedCurrency, convertToUSD, convertFromUSD, formatCurrency } = useCurrency();
  const { getUIText } = useLanguage();
  const [goals, setGoals] = useLocalStorage<Goal[]>(LOCAL_STORAGE_KEYS.FINANCIAL_GOALS, []);
  const { addTransaction } = useTransactions();
  const { incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory } = useCategories(); // Added expenseCategories and addExpenseCategory


  const addGoal = useCallback((goalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount'>): boolean => {
    const { name, targetAmount, targetDate, description, linkedAccountId, savingsCategoryId } = goalDataInSelectedCurrency;

    if (!name.trim()) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal name cannot be empty.', es: 'El nombre de la meta no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    if (goals.some(g => g.name.toLowerCase() === name.trim().toLowerCase())) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `Goal "${name.trim()}" already exists.`, es: `La meta "${name.trim()}" ya existe.` }), variant: 'destructive' });
      return false;
    }

    const targetAmountInUSD = convertToUSD(Number(targetAmount), selectedCurrency.code);

    const newGoal: Goal = {
      id: crypto.randomUUID(),
      name: name.trim(),
      targetAmount: targetAmountInUSD,
      currentAmount: 0, 
      targetDate: formatISO(parseISO(targetDate), { representation: 'date' }),
      description: description?.trim() || undefined,
      linkedAccountId: linkedAccountId || undefined,
      savingsCategoryId: savingsCategoryId || undefined,
    };
    setGoals(prev => [...prev, newGoal].sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime()));
    toast({ title: getUIText({ en: 'Goal Added', es: 'Meta Añadida' }), description: getUIText({ en: `Goal "${newGoal.name}" has been successfully added.`, es: `La meta "${newGoal.name}" ha sido añadida exitosamente.` }) });
    return true;
  }, [goals, setGoals, toast, convertToUSD, selectedCurrency.code, getUIText]);

  const editGoal = useCallback((id: string, updatedGoalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount'>): boolean => {
    const existingGoal = goals.find(g => g.id === id);
    if (!existingGoal) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal not found.', es: 'Meta no encontrada.' }), variant: 'destructive' });
      return false;
    }

    const { name, targetAmount, targetDate, description, linkedAccountId, savingsCategoryId } = updatedGoalDataInSelectedCurrency;
    const trimmedNewName = name.trim();

    if (!trimmedNewName) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal name cannot be empty.', es: 'El nombre de la meta no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    if (goals.some(g => g.id !== id && g.name.toLowerCase() === trimmedNewName.toLowerCase())) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `Another goal with the name "${trimmedNewName}" already exists.`, es: `Ya existe otra meta con el nombre "${trimmedNewName}".` }), variant: 'destructive' });
      return false;
    }

    const targetAmountInUSD = convertToUSD(Number(targetAmount), selectedCurrency.code);

    setGoals(prev =>
      prev.map(g =>
        g.id === id
          ? {
              ...g,
              name: trimmedNewName,
              targetAmount: targetAmountInUSD,
              targetDate: formatISO(parseISO(targetDate), { representation: 'date' }),
              description: description?.trim() || undefined,
              linkedAccountId: linkedAccountId || undefined,
              savingsCategoryId: savingsCategoryId || undefined,
            }
          : g
      ).sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())
    );
    toast({ title: getUIText({ en: 'Goal Updated', es: 'Meta Actualizada' }), description: getUIText({ en: `Goal "${trimmedNewName}" has been successfully updated.`, es: `La meta "${trimmedNewName}" ha sido actualizada exitosamente.` }) });
    return true;
  }, [goals, setGoals, toast, convertToUSD, selectedCurrency.code, getUIText]);

  const deleteGoal = useCallback((id: string) => {
    const goalToDelete = goals.find(g => g.id === id);
    if (!goalToDelete) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal not found for deletion.', es: 'Meta no encontrada para eliminar.' }), variant: 'destructive' });
      return;
    }
    setGoals(prev => prev.filter(g => g.id !== id));
    toast({ title: getUIText({ en: 'Goal Deleted', es: 'Meta Eliminada' }), description: getUIText({ en: `Goal "${goalToDelete.name}" has been deleted.`, es: `La meta "${goalToDelete.name}" ha sido eliminada.` }) });
  }, [goals, setGoals, toast, getUIText]);

  const getGoalById = useCallback((id: string) => {
    return goals.find(g => g.id === id);
  }, [goals]);

  const contributeToGoal = useCallback((goalId: string, amountInUSD: number): boolean => {
    const goal = goals.find(g => g.id === goalId);
    if (!goal) {
      // This toast might be redundant if the calling function (e.g., TransferProvider) also toasts.
      // toast({ title: getUIText({en: 'Error', es: 'Error'}), description: getUIText({en: 'Goal not found for contribution.', es: 'Meta no encontrada para contribución.'}), variant: 'destructive'});
      return false;
    }
    if (amountInUSD <= 0) {
       // toast({ title: getUIText({en: 'Error', es: 'Error'}), description: getUIText({en: 'Contribution amount must be positive.', es: 'El monto de la contribución debe ser positivo.'}), variant: 'destructive'});
      return false;
    }

    setGoals(prevGoals => 
      prevGoals.map(g => 
        g.id === goalId 
        ? { ...g, currentAmount: g.currentAmount + amountInUSD } 
        : g
      )
    );
    // Toast for contribution via transfer is handled in TransferProvider to give more context
    return true;
  }, [goals, setGoals, getUIText]);

  const ensureCategoryExists = useCallback(async (categoryName: string, type: 'income' | 'expense') => {
    const checkCategories = type === 'income' ? incomeCategories : expenseCategories;
    const addCategory = type === 'income' ? addIncomeCategory : addExpenseCategory;
    if (!checkCategories.find(c => c.toLowerCase() === categoryName.toLowerCase())) {
      addCategory(categoryName);
      await new Promise(resolve => setTimeout(resolve, 50)); 
    }
  }, [incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory]);


  const withdrawFromGoal = useCallback(async (
    goalId: string, 
    details: { 
      destinationAccountId: string; 
      date: string; 
      description?: string;
    }
  ): Promise<boolean> => {
    const goal = goals.find(g => g.id === goalId);
    if (!goal) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal not found.', es: 'Meta no encontrada.' }), variant: 'destructive' });
      return false;
    }
    if (goal.currentAmount <= 0) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal has no funds to withdraw.', es: 'La meta no tiene fondos para retirar.' }), variant: 'destructive' });
      return false;
    }

    const withdrawalAmountInUSD = goal.currentAmount; // Already in USD
    const withdrawalAmountInSelectedCurrency = convertFromUSD(withdrawalAmountInUSD, selectedCurrency.code);
    
    const withdrawalCategoryName = getUIText({ en: 'Goal Withdrawal', es: 'Retiro de Meta' });
    await ensureCategoryExists(withdrawalCategoryName, 'income');

    try {
      addTransaction({
        type: 'income',
        amount: withdrawalAmountInSelectedCurrency, // addTransaction expects amount in selected currency
        category: withdrawalCategoryName,
        paymentMethodId: details.destinationAccountId,
        date: formatISO(parseISO(details.date), { representation: 'date' }),
        description: `${getUIText({ en: 'Funds from goal:', es: 'Fondos de meta:' })} ${goal.name}${details.description ? ` - ${details.description}` : ''}`,
      });

      // Set current amount to 0, then delete (archive)
      setGoals(prevGoals =>
        prevGoals.map(g =>
          g.id === goalId ? { ...g, currentAmount: 0 } : g
        )
      );
      toast({ title: getUIText({ en: 'Goal Funds Withdrawn', es: 'Fondos de Meta Retirados' }), description: `${formatCurrency(withdrawalAmountInUSD)} ${getUIText({ en: 'withdrawn from', es: 'retirados de' })} "${goal.name}".` });
      
      deleteGoal(goalId); // This will also show its own "Goal Deleted" toast

      return true;
    } catch (error) {
      console.error("Error withdrawing funds from goal:", error);
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Failed to withdraw funds.', es: 'Error al retirar los fondos.' }), variant: 'destructive' });
      return false;
    }
  }, [goals, setGoals, addTransaction, convertFromUSD, selectedCurrency.code, toast, getUIText, formatCurrency, ensureCategoryExists, deleteGoal]);


  const contextValue = useMemo(() => ({
    goals,
    addGoal,
    editGoal,
    deleteGoal,
    getGoalById,
    contributeToGoal,
    withdrawFromGoal,
  }), [goals, addGoal, editGoal, deleteGoal, getGoalById, contributeToGoal, withdrawFromGoal]);

  return <GoalContext.Provider value={contextValue}>{children}</GoalContext.Provider>;
};

export const useGoals = () => {
  const context = useContext(GoalContext);
  if (context === undefined) {
    throw new Error('useGoals must be used within a GoalProvider');
  }
  return context;
};
