
"use client";
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TransferForm } from './_components/transfer-form';
import { TransfersList } from './_components/transfers-list';
import { useLanguage } from '@/contexts/language-provider';
import { commonTranslations } from '@/lib/localization-utils';

export default function TransfersPage() {
  const { getUIText, selectedLanguage } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-8 text-foreground">Transfers</h1>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-1">
            <Card className="shadow-lg">
              <CardHeader><CardTitle className="text-xl">New Transfer</CardTitle></CardHeader>
              <CardContent><p>{commonTranslations.loading[selectedLanguage]}</p></CardContent>
            </Card>
          </div>
          <div className="md:col-span-2">
            <Card className="shadow-lg">
              <CardHeader><CardTitle className="text-xl">Transfer History</CardTitle></CardHeader>
              <CardContent><p>{commonTranslations.loading[selectedLanguage]}</p></CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const pageTitle = getUIText({ en: "Transfers", es: "Transferencias" });
  const newTransferTitle = getUIText({ en: "New Transfer", es: "Nueva Transferencia" });
  const historyTitle = getUIText({ en: "Transfer History", es: "Historial de Transferencias" });

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8 text-foreground">{pageTitle}</h1>
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
           <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">{newTransferTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <TransferForm />
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-2">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">{historyTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <TransfersList />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
