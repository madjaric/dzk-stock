import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from 'recharts';
import type { Order } from '../types';
import { monthlySeries, topJerseys, sourceBreakdown } from '../lib/analytics';
import { fmtRsd, fmtRsdShort } from '../lib/format';
import { Card } from './ui';

const useDark = () =>
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

const ChartCard: React.FC<{ title: string; sub?: string; children: React.ReactNode }> = ({ title, sub, children }) => (
  <Card className="p-5">
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
    <div className="h-64">{children}</div>
  </Card>
);

const PALETTE = ['#3478f6','#7c5cfc','#10b981','#f59e0b','#ef4444','#06b6d4','#ec4899','#84cc16','#f97316','#6366f1'];

export const Charts: React.FC<{ orders: Order[] }> = ({ orders }) => {
  const dark   = useDark();
  const grid   = dark ? '#1e293b' : '#e2e8f0';
  const axis   = dark ? '#94a3b8' : '#64748b';
  const months = monthlySeries(orders);
  const top    = topJerseys(orders, 10);
  const srcs   = sourceBreakdown(orders);

  const tip = {
    contentStyle: {
      background: dark ? '#0f172a' : '#fff',
      border: `1px solid ${grid}`, borderRadius: 12, fontSize: 12,
      color: dark ? '#e2e8f0' : '#0f172a',
    },
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="Promet po mesecima" sub="Ukupno za naplatu (RSD)">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={months} margin={{ left: -10, right: 8, top: 8 }}>
            <defs>
              <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3478f6" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#3478f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={grid} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: axis }} />
            <YAxis tickFormatter={fmtRsdShort} tick={{ fontSize: 10, fill: axis }} />
            <Tooltip {...tip} formatter={(v) => [fmtRsd(Number(v)), 'Promet'] as [string,string]} />
            <Area type="monotone" dataKey="revenue" stroke="#3478f6" strokeWidth={2.5} fill="url(#rev)" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Profit po mesecima" sub="Neto profit (RSD)">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={months} margin={{ left: -10, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={grid} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: axis }} />
            <YAxis tickFormatter={fmtRsdShort} tick={{ fontSize: 10, fill: axis }} />
            <Tooltip {...tip} formatter={(v) => [fmtRsd(Number(v)), 'Profit'] as [string,string]} />
            <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Broj ordera po mesecima">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={months} margin={{ left: -10, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={grid} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: axis }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: axis }} />
            <Tooltip {...tip} formatter={(v) => [Number(v), 'Ordera'] as [number,string]} />
            <Bar dataKey="count" fill="#7c5cfc" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Top 10 najprodavanijih modela" sub="po komadima">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={top} layout="vertical" margin={{ left: 8, right: 16, top: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={grid} horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: axis }} />
            <YAxis type="category" dataKey="name" width={120}
              tick={{ fontSize: 10, fill: axis }}
              tickFormatter={(v: string) => v.length > 16 ? v.slice(0, 15) + '…' : v} />
            <Tooltip {...tip} formatter={(v) => [Number(v), 'Komada'] as [number,string]} />
            <Bar dataKey="qty" radius={[0, 6, 6, 0]}>
              {top.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Ordera po izvoru">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={srcs} margin={{ left: -10, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={grid} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: axis }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: axis }} />
            <Tooltip {...tip} formatter={(v) => [Number(v), 'Ordera'] as [number,string]} />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {srcs.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Dresova prodatih po mesecima" sub="ukupna količina komada">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={months} margin={{ left: -10, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={grid} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: axis }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: axis }} />
            <Tooltip {...tip} formatter={(v) => [Number(v), 'Komada'] as [number,string]} />
            <Bar dataKey="dresses" fill="#f59e0b" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
};
