import React from 'react';
import type { Order } from '../types';
import { periodProfit } from '../lib/analytics';
import { fmtRsd } from '../lib/format';
import { Card } from './ui';

export const FinancialOverview: React.FC<{ orders: Order[] }> = ({ orders }) => {
  const p = periodProfit(orders);
  const items = [
    { label: 'Danas',        value: p.today, bar: 'from-brand-500 to-brand-600' },
    { label: 'Ove nedelje',  value: p.week,  bar: 'from-violet-500 to-violet-600' },
    { label: 'Ovog meseca',  value: p.month, bar: 'from-emerald-500 to-emerald-600' },
    { label: 'Ove godine',   value: p.year,  bar: 'from-amber-500 to-amber-600' },
  ];
  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Finansijski pregled · profit (RSD)</h2>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map(it => (
          <div key={it.label} className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{it.label}</div>
            <div className={`mt-1 text-xl font-bold ${it.value >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'}`}>{fmtRsd(it.value)}</div>
            <div className={`mt-3 h-1.5 rounded-full bg-gradient-to-r ${it.bar}`} />
          </div>
        ))}
      </div>
    </Card>
  );
};
