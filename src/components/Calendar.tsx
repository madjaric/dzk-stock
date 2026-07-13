import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Snowflake } from 'lucide-react';
import type { Order } from '../types';
import { byDay } from '../lib/analytics';
import { fmtRsd } from '../lib/format';
import { Card, Button, cx } from './ui';

const MONTHS_SR = ['Januar','Februar','Mart','April','Maj','Jun','Jul','Avgust','Septembar','Oktobar','Novembar','Decembar'];
const DOW_SR    = ['Pon','Uto','Sre','Čet','Pet','Sub','Ned'];

export const Calendar: React.FC<{ orders: Order[] }> = ({ orders }) => {
  const today = new Date();
  const [year,  setYear]  = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const dayMap = useMemo(() => byDay(orders), [orders]);

  const dk = (day: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDow    = (new Date(year, month, 1).getDay() + 6) % 7;

  const maxRev = useMemo(() => {
    let m = 0;
    for (let d = 1; d <= daysInMonth; d++) m = Math.max(m, dayMap.get(dk(d))?.revenue ?? 0);
    return m;
  }, [dayMap, year, month, daysInMonth]);

  const monthTotal = useMemo(() => {
    let rev = 0, cnt = 0, pr = 0, dr = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const x = dayMap.get(dk(d));
      if (x) { rev += x.revenue; cnt += x.count; pr += x.profit; dr += x.dresses; }
    }
    return { rev, cnt, pr, dr };
  }, [dayMap, year, month, daysInMonth]);

  const heat = (rev: number) => {
    if (rev <= 0) return { cell: 'bg-slate-50 dark:bg-slate-800/40', text: 'text-slate-400' };
    const t = maxRev > 0 ? rev / maxRev : 0;
    if (t > 0.66) return { cell: 'bg-rose-500/90', text: 'text-white' };
    if (t > 0.33) return { cell: 'bg-amber-400/80', text: 'text-amber-950' };
    return { cell: 'bg-sky-300/60 dark:bg-sky-500/30', text: 'text-sky-950 dark:text-sky-100' };
  };

  const prev = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const next = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Kalendar prometa · {MONTHS_SR[month]} {year}
        </h2>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={prev}><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="outline" size="sm"
            onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth()); }}>Danas</Button>
          <Button variant="ghost" size="sm" onClick={next}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        <span>Promet: <b className="text-slate-800 dark:text-slate-100">{fmtRsd(monthTotal.rev)}</b></span>
        <span>Profit: <b className="text-emerald-600 dark:text-emerald-400">{fmtRsd(monthTotal.pr)}</b></span>
        <span>Ordera: <b className="text-slate-800 dark:text-slate-100">{monthTotal.cnt}</b></span>
        <span>Dresova: <b className="text-slate-800 dark:text-slate-100">{monthTotal.dr}</b></span>
        <span className="ml-auto inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><Flame className="h-3.5 w-3.5 text-rose-500" /> hot</span>
          <span className="inline-flex items-center gap-1"><Snowflake className="h-3.5 w-3.5 text-sky-400" /> cold</span>
        </span>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {DOW_SR.map(d => (
          <div key={d} className="pb-1 text-center text-[11px] font-semibold text-slate-400">{d}</div>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <div key={`e${i}`} />;
          const data = dayMap.get(dk(day));
          const rev  = data?.revenue ?? 0;
          const h    = heat(rev);
          const isToday = year === today.getFullYear() && month === today.getMonth() && day === today.getDate();
          return (
            <div key={day} className={cx(
              'flex min-h-[68px] flex-col rounded-xl p-2 transition', h.cell,
              isToday && 'ring-2 ring-brand-500 ring-offset-1 dark:ring-offset-slate-900')}>
              <span className={cx('text-xs font-semibold', rev > 0 ? h.text : 'text-slate-400')}>{day}</span>
              {data && (
                <div className="mt-auto">
                  <div className={cx('text-[11px] font-bold leading-tight', h.text)}>{fmtRsd(rev)}</div>
                  <div className={cx('text-[10px] leading-tight opacity-80', h.text)}>{data.count} ord.</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[11px] text-slate-400">
        Boja po dnevnom prometu — crveno = hot (najjači dan), plavo = cold, sivo = nema prodaje.
      </p>
    </Card>
  );
};
