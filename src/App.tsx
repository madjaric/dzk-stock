import React, { useState } from 'react';
import {
  LayoutDashboard, ShoppingBag, Boxes, CalendarDays,
  BarChart3, Calculator as CalcIcon, Sun, Moon, FileText, Shirt,
} from 'lucide-react';
import { useStore } from './lib/useStore';
import { exportPdf } from './lib/io';
import { StatCards }         from './components/StatCards';
import { FinancialOverview } from './components/FinancialOverview';
import { ProfitCalculator }  from './components/Calculator';
import { Charts }            from './components/Charts';
import { OrdersTable }       from './components/OrdersTable';
import { Inventory }         from './components/Inventory';
import { Calendar }          from './components/Calendar';
import { Button, cx }        from './components/ui';
import type { Order }        from './types';

type Tab = 'dashboard' | 'orderi' | 'inventar' | 'kalendar' | 'analitika' | 'kalkulator';

const NAV: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard',  label: 'Dashboard',  icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'orderi',     label: 'Orderi',     icon: <ShoppingBag className="h-4 w-4" /> },
  { id: 'inventar',   label: 'Na stanju',  icon: <Boxes className="h-4 w-4" /> },
  { id: 'kalendar',   label: 'Kalendar',   icon: <CalendarDays className="h-4 w-4" /> },
  { id: 'analitika',  label: 'Analitika',  icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'kalkulator', label: 'Kalkulator', icon: <CalcIcon className="h-4 w-4" /> },
];

export default function App() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>('dashboard');

  return (
    <div className="min-h-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1400px]">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-6 dark:border-slate-800 dark:bg-slate-900 lg:flex">
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Shirt className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold leading-tight text-slate-900 dark:text-white">DresZaKes</div>
              <div className="text-[11px] text-slate-400">prodaja · zarada · stanje</div>
            </div>
          </div>
          <nav className="mt-8 space-y-1">
            {NAV.map(n => (
              <button key={n.id} onClick={() => setTab(n.id)}
                className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  tab === n.id
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800')}>
                {n.icon} {n.label}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-400 dark:bg-slate-800/50">
            Podaci se čuvaju lokalno u pretraživaču.<br />Valuta: <b>RSD</b>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 sm:px-6">
            <div className="flex items-center gap-2 lg:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white"><Shirt className="h-4 w-4" /></span>
            </div>
            <nav className="flex gap-1 overflow-x-auto lg:hidden">
              {NAV.map(n => (
                <button key={n.id} onClick={() => setTab(n.id)}
                  className={cx('whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium',
                    tab === n.id ? 'bg-brand-600 text-white' : 'text-slate-500')}>
                  {n.label}
                </button>
              ))}
            </nav>
            <h1 className="hidden text-lg font-bold text-slate-900 dark:text-white lg:block">
              {NAV.find(n => n.id === tab)?.label}
            </h1>
            <div className="ml-auto flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => exportPdf(store.orders)}>
                <FileText className="h-4 w-4" /> PDF
              </Button>
              <button onClick={store.toggleTheme} aria-label="Tema"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
                {store.settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </header>

          <div className="space-y-5 p-4 sm:p-6">
            {tab === 'dashboard' && <>
              <StatCards orders={store.orders} />
              <FinancialOverview orders={store.orders} />
              <div className="grid gap-5 xl:grid-cols-3">
                <div className="xl:col-span-2"><Charts orders={store.orders} /></div>
                <ProfitCalculator />
              </div>
              <Calendar orders={store.orders} />
            </>}

            {tab === 'orderi' && (
              <OrdersTable
                orders={store.orders} inventory={store.inventory} settings={store.settings}
                onAdd={store.addOrder as (o: Omit<Order,'id'|'orderNumber'>) => void}
                onUpdate={store.updateOrder} onDelete={store.deleteOrder} onImport={store.mergeImported}
              />
            )}

            {tab === 'inventar' && (
              <Inventory inventory={store.inventory} settings={store.settings}
                onAdd={store.addInventory} onUpdate={store.updateInventory} onDelete={store.deleteInventory} />
            )}

            {tab === 'kalendar' && <>
              <Calendar orders={store.orders} />
              <FinancialOverview orders={store.orders} />
            </>}

            {tab === 'analitika' && <>
              <StatCards orders={store.orders} />
              <Charts orders={store.orders} />
            </>}

            {tab === 'kalkulator' && (
              <div className="grid gap-5 lg:grid-cols-2">
                <ProfitCalculator />
                <FinancialOverview orders={store.orders} />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
