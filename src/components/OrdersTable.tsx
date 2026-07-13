import React, { useMemo, useRef, useState } from 'react';
import {
  Plus, Search, Pencil, Trash2, ArrowUpDown,
  FileDown, FileUp, ChevronDown, ChevronRight, Eye,
} from 'lucide-react';
import type { Order, OrderStatus, InventoryItem, Settings } from '../types';
import { ORDER_STATUSES, calcOrder } from '../types';
import { fmtRsd } from '../lib/format';
import { exportXlsx, importXlsx } from '../lib/io';
import { Button, Card, Input, Select, StatusBadge, Modal, cx } from './ui';
import { OrderForm } from './OrderForm';

export const OrdersTable: React.FC<{
  orders: Order[];
  inventory: InventoryItem[];
  settings: Settings;
  onAdd: (o: Omit<Order, 'id' | 'orderNumber'>) => void;
  onUpdate: (o: Order) => void;
  onDelete: (id: string) => void;
  onImport: (rows: Order[]) => void;
}> = ({ orders, inventory, settings, onAdd, onUpdate, onDelete, onImport }) => {
  const [query,     setQuery]     = useState('');
  const [status,    setStatus]    = useState<'all' | OrderStatus>('all');
  const [sortAsc,   setSortAsc]   = useState(false);
  const [expanded,  setExpanded]  = useState<Set<string>>(new Set());
  const [adding,    setAdding]    = useState(false);
  const [editing,   setEditing]   = useState<Order | null>(null);
  const [viewing,   setViewing]   = useState<Order | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => {
    let out = orders.filter(o =>
      o.customer.toLowerCase().includes(query.toLowerCase()) ||
      o.items.some(it => it.jersey.toLowerCase().includes(query.toLowerCase()) ||
                         it.team.toLowerCase().includes(query.toLowerCase())) ||
      String(o.orderNumber).includes(query)
    );
    if (status !== 'all') out = out.filter(o => o.status === status);
    return [...out].sort((a, b) =>
      sortAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  }, [orders, query, status, sortAsc]);

  const toggleExpand = (id: string) =>
    setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const handleImport = async (file?: File) => {
    if (!file) return;
    try { onImport(await importXlsx(file)); }
    catch { alert('Greška pri učitavanju fajla.'); }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input className="pl-9" placeholder="Pretraga po kupcu, dresu, broju ordera…"
            value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <Select className="w-auto min-w-[150px]" value={status}
          onChange={e => setStatus(e.target.value as 'all' | OrderStatus)}>
          <option value="all">Svi statusi</option>
          {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Button variant="outline" size="md" onClick={() => setSortAsc(v => !v)}>
          <ArrowUpDown className="h-4 w-4" /> Datum {sortAsc ? '↑' : '↓'}
        </Button>
        <Button variant="outline" onClick={() => exportXlsx(orders)}>
          <FileDown className="h-4 w-4" /> Excel
        </Button>
        <Button variant="outline" onClick={() => fileRef.current?.click()}>
          <FileUp className="h-4 w-4" /> Import
        </Button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden"
          onChange={e => handleImport(e.target.files?.[0])} />
        <Button onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" /> Novi order
        </Button>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="w-8 px-3 py-3" />
                {['#', 'Datum', 'Kupac', 'Artikala', 'Kom.', 'Iznos', 'Profit', 'Status', ''].map(h => (
                  <th key={h} className="px-3 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(o => {
                const c    = calcOrder(o);
                const open = expanded.has(o.id);
                return (
                  <React.Fragment key={o.id}>
                    <tr className={cx('border-b border-slate-100 transition dark:border-slate-800/60',
                      'hover:bg-slate-50/70 dark:hover:bg-slate-800/30',
                      open && 'bg-brand-50/40 dark:bg-brand-950/20')}>
                      <td className="px-3 py-3">
                        <button onClick={() => toggleExpand(o.id)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700">
                          {open
                            ? <ChevronDown className="h-4 w-4" />
                            : <ChevronRight className="h-4 w-4" />}
                        </button>
                      </td>
                      <td className="px-3 py-3 font-bold text-brand-600 dark:text-brand-300">
                        #{o.orderNumber}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-600 dark:text-slate-300">{o.date}</td>
                      <td className="px-3 py-3 font-medium text-slate-900 dark:text-white">{o.customer}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{o.items.length}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{c.totalQty}</td>
                      <td className="px-3 py-3 font-semibold text-slate-900 dark:text-white">{fmtRsd(c.gross)}</td>
                      <td className={cx('px-3 py-3 font-semibold',
                        c.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600')}>
                        {fmtRsd(c.profit)}
                      </td>
                      <td className="px-3 py-3"><StatusBadge status={o.status} /></td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1">
                          <button onClick={() => setViewing(o)} title="Pregled"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800">
                            <Eye className="h-4 w-4" />
                          </button>
                          <button onClick={() => setEditing(o)} title="Izmeni"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => setConfirmId(o.id)} title="Obriši"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expandable detail rows */}
                    {open && (
                      <tr className="bg-brand-50/30 dark:bg-brand-950/10">
                        <td colSpan={10} className="px-6 pb-4 pt-2">
                          <div className="rounded-xl border border-brand-100 bg-white p-3 dark:border-brand-900/30 dark:bg-slate-900">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="text-left text-[11px] uppercase tracking-wide text-slate-400">
                                  {['Dres', 'Tim', 'Tip', 'Izdanje', 'Vel.', 'Kom.', 'Jed. cena', 'Ukupno', 'Profit'].map(h => (
                                    <th key={h} className="pb-1.5 pr-4 font-semibold">{h}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {o.items.map(it => (
                                  <tr key={it.id} className="border-t border-slate-100 dark:border-slate-800">
                                    <td className="py-1.5 pr-4 font-medium text-slate-800 dark:text-slate-100">{it.jersey || '—'}</td>
                                    <td className="py-1.5 pr-4 text-slate-600 dark:text-slate-300">{it.team}</td>
                                    <td className="py-1.5 pr-4 text-slate-600 dark:text-slate-300">{it.type}</td>
                                    <td className="py-1.5 pr-4 text-slate-600 dark:text-slate-300">{it.edition}</td>
                                    <td className="py-1.5 pr-4 text-slate-600 dark:text-slate-300">{it.size}</td>
                                    <td className="py-1.5 pr-4 font-bold text-slate-900 dark:text-white">{it.qty}</td>
                                    <td className="py-1.5 pr-4 text-slate-600 dark:text-slate-300">{fmtRsd(it.pricePerUnit)}</td>
                                    <td className="py-1.5 pr-4 font-semibold text-slate-900 dark:text-white">{fmtRsd(it.pricePerUnit * it.qty)}</td>
                                    <td className={cx('py-1.5 font-semibold',
                                      (it.pricePerUnit - it.costPerUnit) * it.qty >= 0
                                        ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500')}>
                                      {fmtRsd((it.pricePerUnit - it.costPerUnit) * it.qty)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            {/* Footer: shipping, discount, totals */}
                            <div className="mt-2 flex flex-wrap gap-4 border-t border-dashed border-slate-200 pt-2 text-xs text-slate-500 dark:border-slate-700">
                              <span>Poštarina: <b className="text-slate-700 dark:text-slate-200">{fmtRsd(o.shipping)}</b></span>
                              {o.discount > 0 && <span>Popust: <b className="text-rose-500">− {fmtRsd(o.discount)}</b></span>}
                              <span>Ukupno za naplatu: <b className="text-brand-600 dark:text-brand-300">{fmtRsd(c.gross)}</b></span>
                              <span>Profit: <b className="text-emerald-600 dark:text-emerald-400">{fmtRsd(c.profit)}</b></span>
                              {o.payment && <span>Plaćanje: <b>{o.payment}</b></span>}
                              {o.source  && <span>Izvor: <b>{o.source}</b></span>}
                              {o.note    && <span>Napomena: <i>{o.note}</i></span>}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={10} className="px-3 py-12 text-center text-sm text-slate-400">
                  Nema ordera. Dodajte prvu porudžbinu.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Prikazano {rows.length} od {orders.length} ordera
        </div>
      </Card>

      {/* View detail modal */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `Order #${viewing.orderNumber} — ${viewing.customer}` : ''} wide>
        {viewing && <OrderDetailView order={viewing} />}
      </Modal>

      {/* Add modal */}
      <Modal open={adding} onClose={() => setAdding(false)} title="Novi order" wide>
        <OrderForm inventory={inventory} settings={settings}
          onSubmit={o => { onAdd(o as Omit<Order, 'id' | 'orderNumber'>); setAdding(false); }}
          onCancel={() => setAdding(false)} />
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Izmena ordera #${editing?.orderNumber}`} wide>
        {editing && (
          <OrderForm initial={editing} inventory={inventory} settings={settings}
            onSubmit={o => { onUpdate(o as Order); setEditing(null); }}
            onCancel={() => setEditing(null)} />
        )}
      </Modal>

      {/* Confirm delete */}
      <Modal open={!!confirmId} onClose={() => setConfirmId(null)} title="Brisanje ordera">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Brisanjem ordera vraća se stanje lagera za sve stavke. Ova akcija je trajna.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmId(null)}>Otkaži</Button>
          <Button variant="danger" onClick={() => { if (confirmId) onDelete(confirmId); setConfirmId(null); }}>
            Obriši order
          </Button>
        </div>
      </Modal>
    </div>
  );
};

// ─── Read-only order detail ───────────────────────────────────────────────────
const OrderDetailView: React.FC<{ order: Order }> = ({ order: o }) => {
  const c = calcOrder(o);
  return (
    <div className="space-y-5">
      <div className="grid gap-3 text-sm sm:grid-cols-3">
        {[
          ['Datum', o.date], ['Kupac', o.customer],
          ['Telefon', o.phone || '—'], ['Adresa', o.address || '—'],
          ['Plaćanje', o.payment || '—'], ['Izvor', o.source || '—'],
          ['Status', o.status], ['Napomena', o.note || '—'],
        ].map(([k, v]) => (
          <div key={k}>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{k}</div>
            <div className="mt-0.5 text-slate-800 dark:text-slate-100">{v}</div>
          </div>
        ))}
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs uppercase text-slate-400 dark:border-slate-700">
            {['Dres','Tim','Tip','Izdanje','Vel.','Kom.','Jed. cena','Ukupno','Profit'].map(h =>
              <th key={h} className="pb-2 pr-3 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {o.items.map(it => (
            <tr key={it.id} className="border-b border-slate-100 dark:border-slate-800">
              <td className="py-2 pr-3 font-medium">{it.jersey}</td>
              <td className="py-2 pr-3 text-slate-500">{it.team}</td>
              <td className="py-2 pr-3 text-slate-500">{it.type}</td>
              <td className="py-2 pr-3 text-slate-500">{it.edition}</td>
              <td className="py-2 pr-3 text-slate-500">{it.size}</td>
              <td className="py-2 pr-3 font-bold">{it.qty}</td>
              <td className="py-2 pr-3">{fmtRsd(it.pricePerUnit)}</td>
              <td className="py-2 pr-3 font-semibold">{fmtRsd(it.pricePerUnit * it.qty)}</td>
              <td className={cx('py-2 font-semibold',
                (it.pricePerUnit - it.costPerUnit) >= 0 ? 'text-emerald-600' : 'text-rose-500')}>
                {fmtRsd((it.pricePerUnit - it.costPerUnit) * it.qty)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800">
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          <span>Dresovi: <b>{fmtRsd(c.subtotal)}</b></span>
          <span>Poštarina: <b>{fmtRsd(o.shipping)}</b></span>
          {o.discount > 0 && <span>Popust: <b className="text-rose-500">− {fmtRsd(o.discount)}</b></span>}
          <span className="font-bold text-brand-600 dark:text-brand-300">Za naplatu: {fmtRsd(c.gross)}</span>
          <span className="font-bold text-emerald-600 dark:text-emerald-400">Profit: {fmtRsd(c.profit)}</span>
        </div>
      </div>
    </div>
  );
};
