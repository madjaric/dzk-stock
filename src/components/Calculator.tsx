import React, { useState } from 'react';
import { fmtRsd, fmtNum } from '../lib/format';
import { Card, Input, Label } from './ui';

export const ProfitCalculator: React.FC = () => {
  const [cost,     setCost]     = useState(2100);
  const [price,    setPrice]    = useState(4700);
  const [shipping, setShipping] = useState(350);
  const [other,    setOther]    = useState(0);
  const [qty,      setQty]      = useState(1);

  const subtotal   = price * qty;
  const totalCost  = cost * qty;
  const gross      = subtotal + shipping - other;           // ukupno za naplatu od kupca
  const lineProfit = subtotal - other - totalCost;          // poštarina neutralna, popust (other) oduzima
  const margin     = subtotal > 0 ? (lineProfit / subtotal) * 100 : 0;
  const roi        = totalCost > 0 ? (lineProfit / totalCost) * 100 : 0;

  const fields: [string, number, (n: number) => void][] = [
    ['Nabavna po kom. (RSD)', cost,     setCost],
    ['Prodajna po kom. (RSD)',price,    setPrice],
    ['Količina',              qty,      setQty],
    ['Poštarina (RSD)',       shipping, setShipping],
    ['Popust (RSD)',          other,    setOther],
  ];

  const results = [
    { label: 'Ukupno za naplatu', value: fmtRsd(gross),      tone: 'text-brand-600 dark:text-brand-300' },
    { label: 'Profit ukupno',     value: fmtRsd(lineProfit), tone: lineProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600' },
    { label: 'Profit / kom',      value: fmtRsd(price - cost), tone: 'text-slate-900 dark:text-white' },
    { label: 'Profit margin',     value: `${fmtNum(margin)} %`, tone: 'text-slate-900 dark:text-white' },
    { label: 'ROI',               value: `${fmtNum(roi)} %`,    tone: 'text-slate-900 dark:text-white' },
  ];

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Kalkulator zarade</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map(([label, val, set]) => (
          <div key={label}>
            <Label>{label}</Label>
            <Input type="number" step="100" value={val}
              onChange={e => set(parseFloat(e.target.value) || 0)} />
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {results.map(r => (
          <div key={r.label} className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{r.label}</div>
            <div className={`mt-1 text-lg font-bold ${r.tone}`}>{r.value}</div>
          </div>
        ))}
      </div>
    </Card>
  );
};
