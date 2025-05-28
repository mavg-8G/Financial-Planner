
"use client";
import type React from 'react';
import { createContext, useContext, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, type AppLanguageCode, APP_LANGUAGES } from '@/lib/constants';

interface LanguageContextType {
  selectedLanguage: AppLanguageCode;
  setSelectedLanguage: (language: AppLanguageCode) => void;
  getUIText: (translations: Record<AppLanguageCode, string> | Record<'en' | 'es', string>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedLanguage, setSelectedLanguage] = useLocalStorage<AppLanguageCode>(
    LOCAL_STORAGE_KEYS.LANGUAGE_PREFERENCE,
    APP_LANGUAGES[0].code // Default to English
  );

  const getUIText = (translations: Record<AppLanguageCode, string> | Record<'en' | 'es', string>): string => {
    return translations[selectedLanguage] || translations['en']; // Fallback to English
  };

  const contextValue = useMemo(() => ({
    selectedLanguage,
    setSelectedLanguage,
    getUIText,
  }), [selectedLanguage, setSelectedLanguage]);

  return <LanguageContext.Provider value={contextValue}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
