
"use client";
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/theme-provider';
import { useLanguage } from '@/contexts/language-provider';
import { useState, useEffect } from 'react';

export function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  const { getUIText } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const lightModeLabel = getUIText({ en: 'Switch to light mode', es: 'Cambiar a modo claro' });
  const darkModeLabel = getUIText({ en: 'Switch to dark mode', es: 'Cambiar a modo oscuro' });
  const toggleThemeLabel = getUIText({ en: 'Toggle theme', es: 'Cambiar tema' });

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" aria-label={toggleThemeLabel} disabled>
        <Sun className="h-5 w-5" /> 
      </Button>
    );
  }

  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === 'light' ? darkModeLabel : lightModeLabel}>
      {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
    </Button>
  );
}
