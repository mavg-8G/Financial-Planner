
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, popularCurrencies as appPopularCurrencies } from '@/lib/constants';
import type { Currency } from '@/lib/types';

interface CurrencyContextType {
  defaultCurrencyCode: string;
  updateDefaultCurrencyCode: (code: string) => void;
  selectedCurrency: Currency;
  conversionRates: { [key: string]: number | null };
  updateConversionRate: (code: string, rate: number | null) => void;
  getSymbol: (currencyCode: string) => string;
  formatCurrency: (amount: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

// Ensure popularCurrencies from constants.ts is treated as Currency[]
const popularCurrencies: Currency[] = appPopularCurrencies as unknown as Currency[];

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [defaultCurrencyCode, setDefaultCurrencyCodeState] = useLocalStorage<string>(
    LOCAL_STORAGE_KEYS.DEFAULT_CURRENCY,
    'USD'
  );

  const [conversionRates, setConversionRatesState] = useLocalStorage<{ [key: string]: number | null }>(
    LOCAL_STORAGE_KEYS.CONVERSION_RATES,
    popularCurrencies.reduce((acc, curr) => {
      if (curr.code !== 'USD') {
        acc[curr.code] = null; 
      }
      return acc;
    }, {} as { [key: string]: number | null })
  );

  const updateDefaultCurrencyCode = useCallback((code: string) => {
    setDefaultCurrencyCodeState(code);
  }, [setDefaultCurrencyCodeState]);

  const updateConversionRate = useCallback((code: string, rate: number | null) => {
    setConversionRatesState(prev => ({ ...prev, [code]: rate }));
  }, [setConversionRatesState]);

  const selectedCurrency = useMemo(() => {
    return popularCurrencies.find(c => c.code === defaultCurrencyCode) || popularCurrencies.find(c => c.code === 'USD')!;
  }, [defaultCurrencyCode]);

  const getSymbol = useCallback((currencyCode: string): string => {
    const currency = popularCurrencies.find(c => c.code === currencyCode);
    return currency ? currency.symbol : '$';
  }, []);

  const formatCurrency = useCallback((amount: number): string => {
    // This basic formatting does not account for locale-specific number formatting or symbol placement
    return `${selectedCurrency.symbol}${amount.toFixed(2)}`;
  }, [selectedCurrency]);

  const contextValue = useMemo(() => ({
    defaultCurrencyCode,
    updateDefaultCurrencyCode,
    selectedCurrency,
    conversionRates,
    updateConversionRate,
    getSymbol,
    formatCurrency,
  }), [defaultCurrencyCode, updateDefaultCurrencyCode, selectedCurrency, conversionRates, updateConversionRate, getSymbol, formatCurrency]);

  return <CurrencyContext.Provider value={contextValue}>{children}</CurrencyContext.Provider>;
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
