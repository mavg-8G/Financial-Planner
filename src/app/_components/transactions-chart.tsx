
"use client";
import React, { useState, useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartTooltipContent, type ChartConfig, ChartContainer } from '@/components/ui/chart';
import type { Transaction } from '@/lib/types'; // Transaction amounts are in USD
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, eachWeekOfInterval, startOfWeek, endOfWeek, eachMonthOfInterval, startOfYear, endOfYear } from 'date-fns';
import type { DateFilterOption } from '@/lib/constants';
import { useCurrency } from '@/contexts/currency-provider'; // Import useCurrency
import { useTheme } from '@/contexts/theme-provider'; // Import useTheme

interface TransactionsChartProps {
  transactions: Transaction[]; // These transactions have amounts in USD
  dateFilterOption: DateFilterOption;
}

interface ChartDataPoint {
  name: string;
  income: number; // USD
  expenses: number; // USD
}

const initialChartConfig = {
  income: {
    label: 'Income',
    color: 'hsl(var(--chart-1))', // Greenish (via CSS var)
  },
  expenses: {
    label: 'Expenses',
    color: 'hsl(var(--chart-2))', // Reddish (via CSS var)
  },
} satisfies ChartConfig;


// This function aggregates data in USD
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

  transactions.forEach(t => { // t.amount is in USD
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
        current.income += t.amount; // USD
      } else {
        current.expenses += t.amount; // USD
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
    income: dataPointsMap.get(name)!.income, // USD
    expenses: dataPointsMap.get(name)!.expenses, // USD
  }));
}

const CustomTooltipContent: React.FC<any> = ({ active, payload, label }) => {
  const { formatCurrency } = useCurrency();
  if (active && payload && payload.length) {
    return (
      <div className="p-2 bg-background border border-border shadow-lg rounded-md text-sm">
        <p className="label font-medium text-foreground">{`${label}`}</p>
        {payload.map((pld: any, index: number) => (
          <p key={index} style={{ color: pld.color }} className="intro">
            {`${pld.name}: ${formatCurrency(pld.value)}`} {/* Format value here */}
          </p>
        ))}
      </div>
    );
  }
  return null;
};


export function TransactionsChart({ transactions, dateFilterOption }: TransactionsChartProps) {
  const [clientNow, setClientNow] = useState<Date | null>(null);
  const [chartConfig, setChartConfig] = useState<ChartConfig>(initialChartConfig);
  const { formatCurrency } = useCurrency(); 
  const { theme } = useTheme(); // Get current theme

  useEffect(() => {
    setClientNow(new Date());
    // This effect runs on mount and whenever the theme changes
    // It reads the current values of CSS variables --chart-1 and --chart-2
    // and sets them as concrete HSL color strings in the chartConfig state.
    const rootStyle = getComputedStyle(document.documentElement);
    const incomeColorValue = rootStyle.getPropertyValue('--chart-1').trim(); // e.g., "145 65% 40%"
    const expensesColorValue = rootStyle.getPropertyValue('--chart-2').trim(); // e.g., "0 70% 50%"
    
    setChartConfig({
        income: {
            label: "Income",
            color: `hsl(${incomeColorValue})`, // Provides the resolved HSL string
        },
        expenses: {
            label: "Expenses",
            color: `hsl(${expensesColorValue})`, // Provides the resolved HSL string
        },
    });

  }, [theme]); // Re-run when theme changes

  if (!clientNow) {
    return <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground">Loading chart...</div>;
  }
  
  const data = aggregateData(transactions, dateFilterOption, clientNow); // data values are in USD

  if (data.length === 0) {
    return <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground">Not enough data to display chart.</div>;
  }

  return (
    // The ChartContainer uses the `chartConfig` state which has resolved color strings.
    // ChartStyle inside ChartContainer will use these resolved strings for --color-income and --color-expenses.
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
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
              content={<CustomTooltipContent />} 
          />
          <Legend />
          {/* The Bar components receive their fill color directly from the chartConfig state */}
          <Bar dataKey="income" fill={chartConfig.income.color} radius={[4, 4, 0, 0]} />
          <Bar dataKey="expenses" fill={chartConfig.expenses.color} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
