import { Coins } from 'lucide-react';
import Link from 'next/link';

export function AppLogo() {
  return (
    <Link href="/" className="flex items-center gap-2 px-2" aria-label="FiscalFlow Home">
      <Coins className="h-7 w-7 text-primary" />
      <span className="text-xl font-semibold text-foreground">
        FiscalFlow
      </span>
    </Link>
  );
}
