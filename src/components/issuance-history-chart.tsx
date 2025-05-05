'use client';

import * as React from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'; // Added ResponsiveContainer
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'; // Import Card components if needed within this component later

type IssuanceDataPoint = {
  period: string;
  issues: number;
};

type IssuanceData = {
  term: IssuanceDataPoint[];
  quarterly: IssuanceDataPoint[];
  halfYearly: IssuanceDataPoint[];
  yearly: IssuanceDataPoint[];
};

interface IssuanceHistoryChartProps {
  data: IssuanceData;
}

const chartConfig = {
  issues: {
    label: 'Items Issued',
    color: 'hsl(var(--primary))', // Use primary color from theme
  },
} satisfies ChartConfig;

type PeriodOption = 'term' | 'quarterly' | 'halfYearly' | 'yearly';

export function IssuanceHistoryChart({ data }: IssuanceHistoryChartProps) {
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

      {/* Render chart based on active tab */}
      <TabsContent value={activePeriod}>
         {/* Use ResponsiveContainer for automatic resizing */}
         <ChartContainer config={chartConfig} className="h-[250px] sm:h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                  <BarChart accessibilityLayer data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}> {/* Adjusted margins for responsiveness */}
                     <CartesianGrid vertical={false} strokeDasharray="3 3" />
                     <XAxis
                        dataKey="period"
                        tickLine={false}
                        tickMargin={10}
                        axisLine={false}
                        // tickFormatter={(value) => value.slice(0, 3)} // Example formatter if needed
                     />
                      <YAxis
                         tickLine={false}
                         axisLine={false}
                         tickMargin={8}
                         // width={30} // Adjust if labels are cut off
                         allowDecimals={false} // Ensure whole numbers on Y-axis
                     />
                     <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="dot" />}
                     />
                     {/* <ChartLegend content={<ChartLegendContent />} /> */} {/* Optional: Add legend if needed */}
                     <Bar dataKey="issues" fill="var(--color-issues)" radius={4} />
                  </BarChart>
              </ResponsiveContainer>
          </ChartContainer>
      </TabsContent>

      {/* Add TabsContent for other periods if needed, though useEffect handles data switching */}
       {/*
       <TabsContent value="term">...</TabsContent>
       <TabsContent value="halfYearly">...</TabsContent>
       <TabsContent value="yearly">...</TabsContent>
       */}

    </Tabs>
  );
}
