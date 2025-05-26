
"use client";
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/theme-provider';
import { useState, useEffect } from 'react';

export function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    // Render a placeholder button on the server and during initial client render
    // to avoid hydration mismatch. It can be disabled or show a generic state.
    return (
      <Button variant="ghost" size="icon" aria-label="Toggle theme" disabled>
        {/* You can use a generic icon or one of the theme icons as a default placeholder */}
        <Sun className="h-5 w-5" /> 
      </Button>
    );
  }

  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
      {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
    </Button>
  );
}
