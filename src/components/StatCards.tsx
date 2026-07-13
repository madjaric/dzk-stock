import React from 'react';
import { TrendingUp, ShoppingBag, Shirt, Calculator, Clock, BarChart2 } from 'lucide-react';
import type { Order } from '../types';
import { computeTotals } from '../lib/analytics';
import { fmtRsd, fmtNum } from '../lib/format';
import { Card } from './ui';

export const StatCards: React.FC<{ orders: Order[] }> = ({ orders }) => {
  const t = computeTotals(orders);
  const items = [
    { label: 'Ukupan promet',          value: fmtRsd(t.totalRevenue),              icon: <TrendingUp className="h-5 w-5" />,  tint: 'text-brand-600 bg-brand-50 dark:bg-brand-500/10 dark:text-brand-300' },
    { label: 'Ukupan profit',           value: fmtRsd(t.totalProfit),               icon: <Calculator className="h-5 w-5" />,  tint: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-300' },
    { label: 'Broj ordera',             value: String(t.totalOrders),               icon: <ShoppingBag className="h-5 w-5" />, tint: 'text-violet-600 bg-violet-50 dark:bg-violet-500/10 dark:text-violet-300' },
    { label: 'Prodatih dresova',        value: String(t.totalDresses),              icon: <Shirt className="h-5 w-5" />,       tint: 'text-sky-600 bg-sky-50 dark:bg-sky-500/10 dark:text-sky-300' },
    { label: 'Prosečna vrednost ordera',value: fmtRsd(t.avgOrderValue),             icon: <BarChart2 className="h-5 w-5" />,   tint: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-300' },
    { label: 'Prosečno kom / order',    value: fmtNum(t.avgItemsPerOrder),          icon: <Clock className="h-5 w-5" />,       tint: 'text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-300' },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
      {items.map(it => (
        <Card key={it.label} className="p-4">
          <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${it.tint}`}>{it.icon}</span>
          <div className="mt-3 text-xl font-bold tracking-tight text-slate-900 dark:text-white break-all">{it.value}</div>
          <div className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{it.label}</div>
        </Card>
      ))}
    </div>
  );
};
