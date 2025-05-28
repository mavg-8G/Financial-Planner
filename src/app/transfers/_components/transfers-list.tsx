
"use client";
import React, { useState, useEffect } from 'react';
import { useTransfers } from '@/contexts/transfer-provider';
import { useLanguage } from '@/contexts/language-provider';
import { TransferListItem } from './transfer-list-item';
import { ScrollArea } from '@/components/ui/scroll-area';

export function TransfersList() {
  const { getTransfers } = useTransfers();
  const { getUIText } = useLanguage();
  const transfers = getTransfers();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadingText = getUIText({ en: "Loading transfers...", es: "Cargando transferencias..." });
  const noTransfersText = getUIText({ en: "No transfers recorded yet.", es: "Aún no se han registrado transferencias." });

  if (!mounted) {
    return <p className="text-center text-muted-foreground mt-8">{loadingText}</p>;
  }

  if (transfers.length === 0) {
    return <p className="text-center text-muted-foreground mt-8">{noTransfersText}</p>;
  }

  return (
    <ScrollArea className="h-[calc(100vh-280px)] sm:h-[calc(100vh-240px)]">
      <div className="space-y-3 pr-4">
        {transfers.map((transfer) => (
          <TransferListItem 
            key={transfer.id} 
            transfer={transfer}
          />
        ))}
      </div>
    </ScrollArea>
  );
}
