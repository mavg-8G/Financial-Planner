"use client";

import { Coins } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/language-provider';

export function AppLogo() {
  const { getUIText } = useLanguage();
  return (
    <Link href="/" className="flex items-center gap-2 px-2" aria-label={getUIText({ en: 'FiscalFlow Home', es: 'FiscalFlow Inicio' })}>
      <Coins className="h-7 w-7 text-primary" />
      <span className="text-xl font-semibold text-foreground">
        FiscalFlow
      </span>
    </Link>
  );
}
