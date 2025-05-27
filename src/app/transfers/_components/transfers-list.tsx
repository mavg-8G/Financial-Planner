
"use client";
import React, { useState, useEffect } from 'react';
import { useTransfers } from '@/contexts/transfer-provider';
import { TransferListItem } from './transfer-list-item';
import { ScrollArea } from '@/components/ui/scroll-area';

export function TransfersList() {
  const { getTransfers } = useTransfers();
  const transfers = getTransfers(); // Already sorted by provider
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <p className="text-center text-muted-foreground mt-8">Loading transfers...</p>;
  }

  if (transfers.length === 0) {
    return <p className="text-center text-muted-foreground mt-8">No transfers recorded yet.</p>;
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
