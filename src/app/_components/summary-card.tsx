
import type React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/contexts/currency-provider'; // Import useCurrency

interface SummaryCardProps {
  title: string;
  value: string | number; // This will be amount in USD if number
  icon?: React.ReactNode;
  className?: string;
  valueClassName?: string;
}

export function SummaryCard({ title, value, icon, className, valueClassName }: SummaryCardProps) {
  const { formatCurrency } = useCurrency();

  return (
    <Card className={cn("shadow-md hover:shadow-lg transition-shadow duration-200", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className={cn("text-2xl font-bold", valueClassName)}>
          {typeof value === 'number' ? formatCurrency(value) : value}
        </div>
      </CardContent>
    </Card>
  );
}
