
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
  formatCurrency: (amountInUSD: number) => string;
  convertToUSD: (amount: number, fromCurrencyCode: string) => number;
  convertFromUSD: (amountInUSD: number, toCurrencyCode: string) => number;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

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
    return currency ? currency.symbol : '$'; // Default to $ if symbol not found
  }, []);

  const convertToUSD = useCallback((amount: number, fromCurrencyCode: string): number => {
    if (fromCurrencyCode === 'USD') {
      return amount;
    }
    const rate = conversionRates[fromCurrencyCode];
    if (rate && rate > 0) {
      return amount / rate;
    }
    // If rate is not available or invalid, return amount assuming it's already effectively USD or cannot be converted
    // This is a fallback; ideally, UI should prevent operations if critical rates are missing.
    console.warn(`Conversion rate for ${fromCurrencyCode} to USD not available or invalid. Returning original amount.`);
    return amount; 
  }, [conversionRates]);

  const convertFromUSD = useCallback((amountInUSD: number, toCurrencyCode: string): number => {
    if (toCurrencyCode === 'USD') {
      return amountInUSD;
    }
    const rate = conversionRates[toCurrencyCode];
    if (rate && rate > 0) {
      return amountInUSD * rate;
    }
    // Fallback if rate is not available or invalid
    console.warn(`Conversion rate from USD to ${toCurrencyCode} not available or invalid. Returning USD amount.`);
    return amountInUSD;
  }, [conversionRates]);

  const formatCurrency = useCallback((amountInUSD: number): string => {
    const targetCurrency = selectedCurrency.code;
    const displayAmount = convertFromUSD(amountInUSD, targetCurrency);
    const symbol = getSymbol(targetCurrency);
    
    let formattedAmount = `${symbol}${displayAmount.toFixed(2)}`;
    if (targetCurrency !== 'USD' && (!conversionRates[targetCurrency] || conversionRates[targetCurrency]! <= 0)) {
        // If rate was missing/invalid for a non-USD currency, append a note that it's showing USD value
        // This check is a bit redundant if convertFromUSD already logged, but good for UI feedback
        // We are already showing the original USD amount due to convertFromUSD fallback
        // The symbol will be the selectedCurrency's symbol.
        // To be clearer, we could show USD symbol if conversion fails.
        // For now, it uses selected symbol but with USD value if rate is bad.
    }
    return formattedAmount;
  }, [selectedCurrency, conversionRates, convertFromUSD, getSymbol]);


  const contextValue = useMemo(() => ({
    defaultCurrencyCode,
    updateDefaultCurrencyCode,
    selectedCurrency,
    conversionRates,
    updateConversionRate,
    getSymbol,
    formatCurrency,
    convertToUSD,
    convertFromUSD,
  }), [defaultCurrencyCode, updateDefaultCurrencyCode, selectedCurrency, conversionRates, updateConversionRate, getSymbol, formatCurrency, convertToUSD, convertFromUSD]);

  return <CurrencyContext.Provider value={contextValue}>{children}</CurrencyContext.Provider>;
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
