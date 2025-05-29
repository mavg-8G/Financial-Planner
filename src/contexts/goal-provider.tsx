
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import type { Goal } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from './currency-provider';
import { useLanguage } from './language-provider';
import { formatISO } from 'date-fns';

interface GoalContextType {
  goals: Goal[];
  addGoal: (goalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount'>) => boolean;
  editGoal: (id: string, updatedGoalDataInSelectedCurrency: Omit<Goal, 'id' | 'currentAmount'>) => boolean;
  deleteGoal: (id: string) => void;
  getGoalById: (id: string) => Goal | undefined;
  contributeToGoal: (goalId: string, amountInUSD: number) => boolean;
}

const GoalContext = createContext<GoalContextType | undefined>(undefined);

export const GoalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { selectedCurrency, convertToUSD, formatCurrency } = useCurrency();
  const { getUIText } = useLanguage();
  const [goals, setGoals] = useLocalStorage<Goal[]>(LOCAL_STORAGE_KEYS.FINANCIAL_GOALS, []);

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
      targetDate: formatISO(new Date(targetDate), { representation: 'date' }),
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
              targetDate: formatISO(new Date(targetDate), { representation: 'date' }),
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
      toast({ title: getUIText({en: 'Error', es: 'Error'}), description: getUIText({en: 'Goal not found for contribution.', es: 'Meta no encontrada para contribución.'}), variant: 'destructive'});
      return false;
    }
    if (amountInUSD <= 0) {
      toast({ title: getUIText({en: 'Error', es: 'Error'}), description: getUIText({en: 'Contribution amount must be positive.', es: 'El monto de la contribución debe ser positivo.'}), variant: 'destructive'});
      return false;
    }

    setGoals(prevGoals => 
      prevGoals.map(g => 
        g.id === goalId 
        ? { ...g, currentAmount: g.currentAmount + amountInUSD } 
        : g
      )
    );
    toast({ title: getUIText({en: 'Funds Added to Goal', es: 'Fondos Añadidos a la Meta'}), description: `${formatCurrency(amountInUSD)} ${getUIText({en: 'added to', es: 'añadidos a'})} "${goal.name}".`});
    return true;
  }, [goals, setGoals, toast, getUIText, formatCurrency]);


  const contextValue = useMemo(() => ({
    goals,
    addGoal,
    editGoal,
    deleteGoal,
    getGoalById,
    contributeToGoal,
  }), [goals, addGoal, editGoal, deleteGoal, getGoalById, contributeToGoal]);

  return <GoalContext.Provider value={contextValue}>{children}</GoalContext.Provider>;
};

export const useGoals = () => {
  const context = useContext(GoalContext);
  if (context === undefined) {
    throw new Error('useGoals must be used within a GoalProvider');
  }
  return context;
};
