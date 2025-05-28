
"use client";
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TransferForm } from './_components/transfer-form';
import { TransfersList } from './_components/transfers-list';
import { useLanguage } from '@/contexts/language-provider';

export default function TransfersPage() {
  const { getUIText } = useLanguage();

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
