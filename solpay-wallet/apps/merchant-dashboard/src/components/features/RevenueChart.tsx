'use client';

import React from 'react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardHeader } from '../ui/Card';
import { Spinner } from '../ui/Utilities';
import { useDashboardStats } from '../../hooks';
import { formatCurrency } from '../../lib/utils';

export const RevenueChart: React.FC = () => {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading) {
    return (
      <Card>
        <CardHeader title="Revenue Overview" />
        <div className="flex items-center justify-center h-64">
          <Spinner size="lg" />
        </div>
      </Card>
    );
  }

  if (!stats || !stats.revenueChart || stats.revenueChart.length === 0) {
    return (
      <Card>
        <CardHeader title="Revenue Overview" />
        <div className="flex items-center justify-center h-64 text-gray-500">
          No revenue data available
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader 
        title="Revenue Overview" 
        subtitle="Last 7 days"
      />
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={stats.revenueChart}>
          <defs>
            <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#9333ea" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#9333ea" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis 
            dataKey="date" 
            stroke="#6b7280"
            tick={{ fontSize: 12 }}
          />
          <YAxis 
            stroke="#6b7280"
            tick={{ fontSize: 12 }}
            tickFormatter={(value) => `${value} SOL`}
          />
          <Tooltip 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-white p-3 rounded-lg shadow-lg border">
                    <p className="text-sm text-gray-600">{payload[0].payload.date}</p>
                    <p className="text-lg font-semibold text-purple-600">
                      {formatCurrency(payload[0].value as number)}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area 
            type="monotone" 
            dataKey="value" 
            stroke="#9333ea" 
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorRevenue)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
};
