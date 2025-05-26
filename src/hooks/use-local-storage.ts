
"use client";
import { useState, useEffect, useCallback } from 'react';

function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        return JSON.parse(item);
      } else {
        window.localStorage.setItem(key, JSON.stringify(initialValue));
        return initialValue;
      }
    } catch (error) {
      console.error(`Error reading localStorage key "${key}" during initializaion:`, error);
      return initialValue;
    }
  });

  const setValue = useCallback(
    (value: T | ((prevState: T) => T)) => {
      if (typeof window !== 'undefined') {
        try {
          setStoredValue((prevState) => {
            const newValue = value instanceof Function ? value(prevState) : value;
            window.localStorage.setItem(key, JSON.stringify(newValue));
            return newValue;
          });
        } catch (error) {
          console.error(`Error setting localStorage key "${key}":`, error);
        }
      }
    },
    [key, setStoredValue] // setStoredValue from useState is stable.
  );
  
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === key && event.newValue) {
         try {
           const newValueFromStorage = JSON.parse(event.newValue);
           // Update state only if it's different to prevent potential loops if this tab caused the change
           setStoredValue(currentVal => {
             if (JSON.stringify(currentVal) !== JSON.stringify(newValueFromStorage)) {
               return newValueFromStorage;
             }
             return currentVal;
           });
         } catch (error) {
            console.error(`Error parsing storage event for key "${key}":`, error);
         }
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageChange);
    }
    
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorageChange);
      }
    };
  }, [key, setStoredValue]); // setStoredValue is stable

  return [storedValue, setValue];
}

export default useLocalStorage;
