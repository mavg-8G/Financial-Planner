
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, DEFAULT_INCOME_CATEGORIES, DEFAULT_EXPENSE_CATEGORIES } from '@/lib/constants';
import type { Goal, GoalStatus } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from './currency-provider';
import { useLanguage } from './language-provider';
import { formatISO, parseISO } from 'date-fns';
import { useTransactions } from './transactions-provider';
import { useCategories } from './category-provider';

interface GoalContextType {
  allGoals: Goal[]; // Changed from 'goals' to 'allGoals'
  addGoal: (goalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount' | 'status'>) => boolean;
  editGoal: (id: string, updatedGoalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount' | 'status'>) => boolean;
  archiveGoal: (id: string) => void; // Renamed from deleteGoal
  getGoalById: (id: string) => Goal | undefined;
  getActiveGoals: () => Goal[];
  getCompletedGoals: () => Goal[];
  getArchivedGoals: () => Goal[];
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
  const [allGoals, setAllGoals] = useLocalStorage<Goal[]>(LOCAL_STORAGE_KEYS.FINANCIAL_GOALS, []);
  const { addTransaction } = useTransactions();
  const { incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory } = useCategories(); 


  const addGoal = useCallback((goalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount' | 'status'>): boolean => {
    const { name, targetAmount, targetDate, description, linkedAccountId, savingsCategoryId } = goalDataInSelectedCurrency;

    if (!name.trim()) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal name cannot be empty.', es: 'El nombre de la meta no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    if (allGoals.some(g => g.name.toLowerCase() === name.trim().toLowerCase() && g.status === 'active')) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `An active goal named "${name.trim()}" already exists.`, es: `Ya existe una meta activa con el nombre "${name.trim()}".` }), variant: 'destructive' });
      return false;
    }

    const targetAmountInUSD = convertToUSD(Number(targetAmount), selectedCurrency.code);

    const newGoal: Goal = {
      id: crypto.randomUUID(),
      name: name.trim(),
      targetAmount: targetAmountInUSD,
      currentAmount: 0, 
      status: 'active',
      targetDate: formatISO(parseISO(targetDate), { representation: 'date' }),
      description: description?.trim() || undefined,
      linkedAccountId: linkedAccountId || undefined,
      savingsCategoryId: savingsCategoryId || undefined,
    };
    setAllGoals(prev => [...prev, newGoal].sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime()));
    toast({ title: getUIText({ en: 'Goal Added', es: 'Meta Añadida' }), description: getUIText({ en: `Goal "${newGoal.name}" has been successfully added.`, es: `La meta "${newGoal.name}" ha sido añadida exitosamente.` }) });
    return true;
  }, [allGoals, setAllGoals, toast, convertToUSD, selectedCurrency.code, getUIText]);

  const editGoal = useCallback((id: string, updatedGoalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount' | 'status'>): boolean => {
    const existingGoal = allGoals.find(g => g.id === id);
    if (!existingGoal || existingGoal.status !== 'active') {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Active goal not found or cannot be edited.', es: 'Meta activa no encontrada o no se puede editar.' }), variant: 'destructive' });
      return false;
    }

    const { name, targetAmount, targetDate, description, linkedAccountId, savingsCategoryId } = updatedGoalDataInSelectedCurrency;
    const trimmedNewName = name.trim();

    if (!trimmedNewName) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal name cannot be empty.', es: 'El nombre de la meta no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    if (allGoals.some(g => g.id !== id && g.name.toLowerCase() === trimmedNewName.toLowerCase() && g.status === 'active')) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `Another active goal with the name "${trimmedNewName}" already exists.`, es: `Ya existe otra meta activa con el nombre "${trimmedNewName}".` }), variant: 'destructive' });
      return false;
    }

    const targetAmountInUSD = convertToUSD(Number(targetAmount), selectedCurrency.code);

    setAllGoals(prev =>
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
  }, [allGoals, setAllGoals, toast, convertToUSD, selectedCurrency.code, getUIText]);

  const archiveGoal = useCallback((id: string) => {
    const goalToArchive = allGoals.find(g => g.id === id);
    if (!goalToArchive) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal not found.', es: 'Meta no encontrada.' }), variant: 'destructive' });
      return;
    }
    if (goalToArchive.status === 'archived') {
      toast({ title: getUIText({ en: 'Info', es: 'Información' }), description: getUIText({ en: 'Goal is already archived.', es: 'La meta ya está archivada.' }), variant: 'default' });
      return;
    }
    setAllGoals(prev => prev.map(g => g.id === id ? { ...g, status: 'archived' } : g));
    toast({ title: getUIText({ en: 'Goal Archived', es: 'Meta Archivada' }), description: getUIText({ en: `Goal "${goalToArchive.name}" has been archived.`, es: `La meta "${goalToArchive.name}" ha sido archivada.` }) });
  }, [allGoals, setAllGoals, toast, getUIText]);

  const getGoalById = useCallback((id: string) => {
    return allGoals.find(g => g.id === id);
  }, [allGoals]);

  const getActiveGoals = useCallback(() => {
    return allGoals.filter(g => g.status === 'active').sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime());
  }, [allGoals]);
  
  const getCompletedGoals = useCallback(() => {
    return allGoals.filter(g => g.status === 'completed').sort((a, b) => new Date(b.targetDate).getTime() - new Date(a.targetDate).getTime()); // Show newest completed first
  }, [allGoals]);

  const getArchivedGoals = useCallback(() => {
    return allGoals.filter(g => g.status === 'archived').sort((a, b) => new Date(b.targetDate).getTime() - new Date(a.targetDate).getTime()); // Show newest archived first
  }, [allGoals]);


  const contributeToGoal = useCallback((goalId: string, amountInUSD: number): boolean => {
    const goal = allGoals.find(g => g.id === goalId);
    if (!goal || goal.status !== 'active') {
      return false;
    }
    if (amountInUSD <= 0) {
      return false;
    }

    setAllGoals(prevGoals => 
      prevGoals.map(g => 
        g.id === goalId 
        ? { ...g, currentAmount: g.currentAmount + amountInUSD } 
        : g
      )
    );
    return true;
  }, [allGoals, setAllGoals]);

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
    const goal = allGoals.find(g => g.id === goalId);
    if (!goal) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal not found.', es: 'Meta no encontrada.' }), variant: 'destructive' });
      return false;
    }
    if (goal.status !== 'active') {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal is not active.', es: 'La meta no está activa.' }), variant: 'destructive' });
      return false;
    }
    if (goal.currentAmount <= 0) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Goal has no funds to withdraw.', es: 'La meta no tiene fondos para retirar.' }), variant: 'destructive' });
      return false;
    }

    const withdrawalAmountInUSD = goal.currentAmount;
    const withdrawalAmountInSelectedCurrency = convertFromUSD(withdrawalAmountInUSD, selectedCurrency.code);
    
    const withdrawalCategoryName = getUIText({ en: 'Goal Withdrawal', es: 'Retiro de Meta' });
    await ensureCategoryExists(withdrawalCategoryName, 'income');

    try {
      addTransaction({
        type: 'income',
        amount: withdrawalAmountInSelectedCurrency, 
        category: withdrawalCategoryName,
        paymentMethodId: details.destinationAccountId,
        date: formatISO(parseISO(details.date), { representation: 'date' }),
        description: `${getUIText({ en: 'Funds from goal:', es: 'Fondos de meta:' })} ${goal.name}${details.description ? ` - ${details.description}` : ''}`,
      });

      setAllGoals(prevGoals =>
        prevGoals.map(g =>
          g.id === goalId ? { ...g, currentAmount: 0, status: 'completed' } : g
        ).sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())
      );
      toast({ title: getUIText({ en: 'Goal Funds Withdrawn & Completed', es: 'Fondos de Meta Retirados y Meta Completada' }), description: `${formatCurrency(withdrawalAmountInUSD)} ${getUIText({ en: 'withdrawn from', es: 'retirados de' })} "${goal.name}".` });
      
      return true;
    } catch (error) {
      console.error("Error withdrawing funds from goal:", error);
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Failed to withdraw funds.', es: 'Error al retirar los fondos.' }), variant: 'destructive' });
      return false;
    }
  }, [allGoals, setAllGoals, addTransaction, convertFromUSD, selectedCurrency.code, toast, getUIText, formatCurrency, ensureCategoryExists]);


  const contextValue = useMemo(() => ({
    allGoals,
    addGoal,
    editGoal,
    archiveGoal,
    getGoalById,
    getActiveGoals,
    getCompletedGoals,
    getArchivedGoals,
    contributeToGoal,
    withdrawFromGoal,
  }), [allGoals, addGoal, editGoal, archiveGoal, getGoalById, getActiveGoals, getCompletedGoals, getArchivedGoals, contributeToGoal, withdrawFromGoal]);

  return <GoalContext.Provider value={contextValue}>{children}</GoalContext.Provider>;
};

export const useGoals = () => {
  const context = useContext(GoalContext);
  if (context === undefined) {
    throw new Error('useGoals must be used within a GoalProvider');
  }
  return context;
};

