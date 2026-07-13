import type { Order } from '../types';
import { calcOrder } from '../types';
import { monthLabel } from './format';

const active = (o: Order) => o.status !== 'Otkazano';

// ─── Dashboard totals ─────────────────────────────────────────────────────────
export interface DashboardTotals {
  totalOrders: number;
  totalDresses: number;
  totalRevenue: number;
  totalProfit: number;
  avgOrderValue: number;
  avgItemsPerOrder: number;
  activeOrders: number;
}

export const computeTotals = (orders: Order[]): DashboardTotals => {
  const a = orders.filter(active);
  const totalOrders  = a.length;
  const totalDresses = a.reduce((s, o) => s + calcOrder(o).totalQty, 0);
  const totalRevenue = a.reduce((s, o) => s + calcOrder(o).gross, 0);
  const totalProfit  = a.reduce((s, o) => s + calcOrder(o).profit, 0);
  const activeOrders = orders.filter(o => o.status === 'Poručeno' || o.status === 'Poslato').length;
  return {
    totalOrders, totalDresses, totalRevenue, totalProfit,
    avgOrderValue:    totalOrders ? totalRevenue / totalOrders : 0,
    avgItemsPerOrder: totalOrders ? totalDresses / totalOrders : 0,
    activeOrders,
  };
};

// ─── Period profits ───────────────────────────────────────────────────────────
export const periodProfit = (orders: Order[]) => {
  const a = orders.filter(active);
  const now = new Date();
  const sod  = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dow   = (now.getDay() + 6) % 7;
  const sow  = new Date(sod); sow.setDate(sod.getDate() - dow);
  const som  = new Date(now.getFullYear(), now.getMonth(), 1);
  const soy  = new Date(now.getFullYear(), 0, 1);
  const sum = (from: Date) =>
    a.filter(o => new Date(o.date + 'T00:00') >= from)
     .reduce((s, o) => s + calcOrder(o).profit, 0);
  return { today: sum(sod), week: sum(sow), month: sum(som), year: sum(soy) };
};

// ─── Monthly series ───────────────────────────────────────────────────────────
export interface MonthRow { ym: string; label: string; revenue: number; profit: number; count: number; dresses: number; }

export const monthlySeries = (orders: Order[]): MonthRow[] => {
  const map = new Map<string, MonthRow>();
  orders.filter(active).forEach(o => {
    const ym  = o.date.slice(0, 7);
    const row = map.get(ym) ?? { ym, label: monthLabel(ym), revenue: 0, profit: 0, count: 0, dresses: 0 };
    const c   = calcOrder(o);
    row.revenue  += c.gross;
    row.profit   += c.profit;
    row.count    += 1;
    row.dresses  += c.totalQty;
    map.set(ym, row);
  });
  return [...map.values()].sort((a, b) => a.ym.localeCompare(b.ym));
};

// ─── Top jerseys ──────────────────────────────────────────────────────────────
export interface TopRow { name: string; qty: number; profit: number; }

export const topJerseys = (orders: Order[], n = 10): TopRow[] => {
  const map = new Map<string, TopRow>();
  orders.filter(active).forEach(o =>
    o.items.forEach(it => {
      const key = `${it.team} ${it.type} ${it.edition}`;
      const row = map.get(key) ?? { name: key, qty: 0, profit: 0 };
      row.qty    += it.qty;
      row.profit += (it.pricePerUnit - it.costPerUnit) * it.qty;
      map.set(key, row);
    })
  );
  return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, n);
};

// ─── Day-level for calendar ───────────────────────────────────────────────────
export interface DayData { revenue: number; count: number; profit: number; dresses: number; }

export const byDay = (orders: Order[]): Map<string, DayData> => {
  const map = new Map<string, DayData>();
  orders.filter(active).forEach(o => {
    const c   = calcOrder(o);
    const row = map.get(o.date) ?? { revenue: 0, count: 0, profit: 0, dresses: 0 };
    row.revenue  += c.gross;
    row.count    += 1;
    row.profit   += c.profit;
    row.dresses  += c.totalQty;
    map.set(o.date, row);
  });
  return map;
};

// ─── Source breakdown ─────────────────────────────────────────────────────────
export interface SourceRow { name: string; count: number; revenue: number; }

export const sourceBreakdown = (orders: Order[]): SourceRow[] => {
  const map = new Map<string, SourceRow>();
  orders.filter(active).forEach(o => {
    const src = o.source || 'Nepoznato';
    const row = map.get(src) ?? { name: src, count: 0, revenue: 0 };
    row.count   += 1;
    row.revenue += calcOrder(o).gross;
    map.set(src, row);
  });
  return [...map.values()].sort((a, b) => b.count - a.count);
};
