"use client";

import Link from 'next/link';
import { useLanguage } from '@/contexts/language-provider';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export function UserMenuContent() {
  const { getUIText } = useLanguage();
  return (
    <DropdownMenuContent align="end">
      <DropdownMenuLabel>{getUIText({ en: 'My Account', es: 'Mi Cuenta' })}</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem asChild>
        <Link href="/settings">{getUIText({ en: 'Settings', es: 'Configuración' })}</Link>
      </DropdownMenuItem>
      <DropdownMenuItem disabled>{getUIText({ en: 'Support', es: 'Soporte' })}</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem disabled>{getUIText({ en: 'Log out', es: 'Cerrar Sesión' })}</DropdownMenuItem>
    </DropdownMenuContent>
  );
}
