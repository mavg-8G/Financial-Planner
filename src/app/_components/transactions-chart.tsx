"use client";
import React, { useState, useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { type ChartConfig, ChartContainer } from '@/components/ui/chart';
import type { Transaction } from '@/lib/types';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, eachWeekOfInterval, startOfWeek, endOfWeek, eachMonthOfInterval, startOfYear, endOfYear } from 'date-fns';
import type { DateFilterOption } from '@/lib/constants';
import { useCurrency } from '@/contexts/currency-provider';
import { useTheme } from '@/contexts/theme-provider';
import { useLanguage } from '@/contexts/language-provider'; // Import useLanguage

interface TransactionsChartProps {
  transactions: Transaction[];
  dateFilterOption: DateFilterOption;
}

interface ChartDataPoint {
  name: string;
  income: number;
  expenses: number;
}

const getInitialChartConfig = (getUIText: (translations: Record<string, string>) => string): ChartConfig => ({
  income: {
    label: getUIText({ en: 'Income', es: 'Ingresos' }),
    color: 'hsl(var(--chart-1))',
  },
  expenses: {
    label: getUIText({ en: 'Expenses', es: 'Gastos' }),
    color: 'hsl(var(--chart-2))',
  },
});


function aggregateData(transactions: Transaction[], dateFilterOption: DateFilterOption, now: Date): ChartDataPoint[] {
  let interval: Interval;
  let dateFormat: string;
  let dataPointsMap: Map<string, { income: number; expenses: number }> = new Map();
  let datePointsGenerator: (interval: Interval) => Date[];

  switch (dateFilterOption) {
    case 'Today':
      const todayStr = format(now, 'MMM d');
      dataPointsMap.set(todayStr, { income: 0, expenses: 0 });
      dateFormat = 'MMM d'; 
      interval = { start: now, end: now }; 
      datePointsGenerator = () => [now]; 
      break;
    case 'This Week':
      interval = { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
      dateFormat = 'MMM d';
      datePointsGenerator = eachDayOfInterval;
      break;
    case 'This Month':
      interval = { start: startOfMonth(now), end: endOfMonth(now) };
      dateFormat = 'd'; 
      datePointsGenerator = eachDayOfInterval;
      break;
    case 'This Year':
      interval = { start: startOfYear(now), end: endOfYear(now) };
      dateFormat = 'MMM'; 
      datePointsGenerator = (intrv) => eachMonthOfInterval(intrv).map(startOfMonth);
      break;
    default:
      return [];
  }
  
  if (datePointsGenerator && interval) {
    datePointsGenerator(interval).forEach(date => {
      const key = format(date, dateFormat);
      if (!dataPointsMap.has(key)) { 
        dataPointsMap.set(key, { income: 0, expenses: 0 });
      }
    });
  }

  transactions.forEach(t => {
    const date = parseISO(t.date);
    let key: string;

    if (dateFilterOption === 'Today') {
        key = format(now, 'MMM d');
    } else if (dateFilterOption === 'This Week' || dateFilterOption === 'This Month') {
        key = format(date, dateFormat);
    } else { 
        key = format(startOfMonth(date), dateFormat); 
    }

    if (dataPointsMap.has(key)) {
      const current = dataPointsMap.get(key)!;
      if (t.type === 'income') {
        current.income += t.amount;
      } else {
        current.expenses += t.amount;
      }
    }
  });
  
  if ((dateFilterOption === 'This Week' || dateFilterOption === 'This Month') && interval && datePointsGenerator) {
    const allDays = datePointsGenerator(interval);
    allDays.forEach(day => {
      const key = format(day, dateFormat);
      if (!dataPointsMap.has(key)) {
        dataPointsMap.set(key, { income: 0, expenses: 0 });
      }
    });
  }

  const sortedKeys = Array.from(dataPointsMap.keys());
  if (dateFilterOption === 'This Month') {
    sortedKeys.sort((a,b) => parseInt(a) - parseInt(b));
  } else if (dateFilterOption === 'This Year') {
     const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
     sortedKeys.sort((a,b) => monthOrder.indexOf(a) - monthOrder.indexOf(b));
  }

  return sortedKeys.map(name => ({
    name,
    income: dataPointsMap.get(name)!.income,
    expenses: dataPointsMap.get(name)!.expenses,
  }));
}

const CustomTooltipContent: React.FC<any> = ({ active, payload, label, config }) => {
  const { formatCurrency } = useCurrency();
  if (active && payload && payload.length && config) {
    return (
      <div className="p-2 bg-background border border-border shadow-lg rounded-md text-sm">
        <p className="label font-medium text-foreground">{`${label}`}</p>
        {payload.map((pld: any, index: number) => {
          const dataKey = pld.dataKey as 'income' | 'expenses';
          const legendLabel = config[dataKey]?.label || pld.name;
          return (
            <p key={index} style={{ color: pld.color }} className="intro">
              {`${legendLabel}: ${formatCurrency(pld.value)}`}
            </p>
          );
        })}
      </div>
    );
  }
  return null;
};


export function TransactionsChart({ transactions, dateFilterOption }: TransactionsChartProps) {
  const [clientNow, setClientNow] = useState<Date | null>(null);
  const { getUIText } = useLanguage(); // Get language context
  const [chartConfig, setChartConfig] = useState<ChartConfig>(getInitialChartConfig(getUIText));
  const { formatCurrency } = useCurrency(); 
  const { theme } = useTheme();

  useEffect(() => {
    setClientNow(new Date());
    const rootStyle = getComputedStyle(document.documentElement);
    const incomeColorValue = rootStyle.getPropertyValue('--chart-1').trim();
    const expensesColorValue = rootStyle.getPropertyValue('--chart-2').trim();
    
    setChartConfig({
        income: {
            label: getUIText({ en: 'Income', es: 'Ingresos' }),
            color: `hsl(${incomeColorValue})`,
        },
        expenses: {
            label: getUIText({ en: 'Expenses', es: 'Gastos' }),
            color: `hsl(${expensesColorValue})`,
        },
    });

  }, [theme, getUIText]); // Re-run when theme or language changes

  if (!clientNow) {
    return <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground">{getUIText({ en: 'Loading chart...', es: 'Cargando gráfica...' })}</div>;
  }
  
  const data = aggregateData(transactions, dateFilterOption, clientNow);

  if (data.length === 0) {
    return <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground">{getUIText({ en: 'Not enough data to display chart.', es: 'No hay suficientes datos para mostrar la gráfica.' })}</div>;
  }

  return (
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 5, right: 20, left: -16, bottom: 5 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis 
            tickLine={false} 
            axisLine={false} 
            tickMargin={8} 
            tickFormatter={(value) => formatCurrency(value).replace(/(\.00$)/, '')} 
          />
          <Tooltip
              cursorClassName="fill-muted"
              content={<CustomTooltipContent config={chartConfig} />} // Pass config here
          />
          <Legend />
          <Bar dataKey="income" fill={chartConfig.income.color} radius={[4, 4, 0, 0]} name={chartConfig.income.label as string} />
          <Bar dataKey="expenses" fill={chartConfig.expenses.color} radius={[4, 4, 0, 0]} name={chartConfig.expenses.label as string} />
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
