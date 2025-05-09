'use client';

import * as React from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


type FulfillmentDataPoint = {
  period: string;
  issues: number; 
};

type FulfillmentData = {
  term: FulfillmentDataPoint[];
  quarterly: FulfillmentDataPoint[];
  halfYearly: FulfillmentDataPoint[];
  yearly: FulfillmentDataPoint[];
};

interface FulfillmentHistoryChartProps {
  data: FulfillmentData;
}

const chartConfig = {
  issues: { 
    label: 'Items Fulfilled',
    color: 'hsl(var(--primary))', 
  },
} satisfies ChartConfig;

type PeriodOption = 'term' | 'quarterly' | 'halfYearly' | 'yearly';

export function FulfillmentHistoryChart({ data }: FulfillmentHistoryChartProps) {
  const [activePeriod, setActivePeriod] = React.useState<PeriodOption>('quarterly');
  const [chartData, setChartData] = React.useState(data.quarterly);

  React.useEffect(() => {
    setChartData(data[activePeriod]);
  }, [activePeriod, data]);

  const handlePeriodChange = (value: string) => {
    setActivePeriod(value as PeriodOption);
  };

  return (
    <Tabs defaultValue={activePeriod} onValueChange={handlePeriodChange} className="w-full">
      <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 mb-4">
        <TabsTrigger value="term">Termly</TabsTrigger>
        <TabsTrigger value="quarterly">Quarterly</TabsTrigger>
        <TabsTrigger value="halfYearly">Half-Yearly</TabsTrigger>
        <TabsTrigger value="yearly">Yearly</TabsTrigger>
      </TabsList>

      <TabsContent value={activePeriod}>
         <ChartContainer config={chartConfig} className="h-[250px] sm:h-[300px] md:h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                  <BarChart accessibilityLayer data={chartData} margin={{ top: 5, right: 20, left: 5, bottom: 5 }}> 
                     <CartesianGrid vertical={false} strokeDasharray="3 3" />
                     <XAxis
                        dataKey="period"
                        tickLine={false}
                        tickMargin={10}
                        axisLine={false}
                     />
                      <YAxis
                         tickLine={false}
                         axisLine={false}
                         tickMargin={8}
                         allowDecimals={false} 
                     />
                     <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="dot" />}
                     />
                     <Legend />
                     <Bar dataKey="issues" fill="var(--color-issues)" radius={4} />
                  </BarChart>
              </ResponsiveContainer>
          </ChartContainer>
      </TabsContent>
    </Tabs>
  );
}
