import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    label: string;
  };
}

export function StatCard({ title, value, subtitle, icon: Icon, trend }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <span className="text-sm font-medium text-gray-500">{title}</span>
        <div className="p-2 bg-indigo-50 rounded-lg">
          <Icon className="w-5 h-5 text-indigo-600" />
        </div>
      </div>
      <div className="text-3xl font-bold text-gray-900">{value}</div>
      {(subtitle || trend) && (
        <div className="flex items-center mt-1 text-xs">
          {trend && (
            <span
              className={cn(
                'font-medium mr-1',
                trend.value > 0
                  ? 'text-emerald-600'
                  : trend.value < 0
                  ? 'text-red-500'
                  : 'text-gray-500'
              )}
            >
              {trend.value > 0 ? '+' : ''}
              {trend.value}%
            </span>
          )}
          <span className="text-gray-500">{trend?.label || subtitle}</span>
        </div>
      )}
    </div>
  );
}
