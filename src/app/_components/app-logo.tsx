
"use client";

import { Coins } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/language-provider';
import { useState, useEffect } from 'react';

export function AppLogo() {
  const { getUIText, selectedLanguage } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const ariaLabel = mounted ? getUIText({ en: 'FiscalFlow Home', es: 'FiscalFlow Inicio' }) : 'FiscalFlow Home';

  return (
    <Link href="/" className="flex items-center gap-2 px-2" aria-label={ariaLabel}>
      <Coins className="h-7 w-7 text-primary" />
      <span className="text-xl font-semibold text-foreground">
        FiscalFlow
      </span>
    </Link>
  );
}
