import React from 'react';
import { AlertTriangle, CheckCircle2, AlertCircle } from 'lucide-react';

interface StockBadgeProps {
  disponibile: number;
  minima: number;
}

export function StockBadge({ disponibile, minima }: StockBadgeProps) {
  // Critico: qty <= min
  if (disponibile <= minima) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800">
        <AlertTriangle className="w-3 h-3 mr-1" />
        ⚠ Critico ({disponibile})
      </span>
    );
  }

  // Attenzione: qty <= min * 1.2
  if (disponibile <= minima * 1.2) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
        <AlertCircle className="w-3 h-3 mr-1" />
        Attenzione ({disponibile})
      </span>
    );
  }

  // Regolare
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
      <CheckCircle2 className="w-3 h-3 mr-1" />
      ✓ Regolare ({disponibile})
    </span>
  );
}
