import React, { useState, useCallback, useMemo } from 'react';
import { Plus, Trash2, Package, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import type { Order, OrderItem, OrderStatus, InventoryItem, Settings, Size } from '../types';
import { ORDER_STATUSES, SIZES, calcOrder, inventoryLabel } from '../types';
import { uid } from '../lib/storage';
import { fmtRsd } from '../lib/format';
import { Button, Input, Label, Select, Combobox, cx } from './ui';

// ─── Empty helpers ─────────────────────────────────────────────────────────────
const emptyItem = (): OrderItem => ({
  id: uid(), jersey: '', team: '', type: 'Home', edition: 'Fan',
  size: 'M', qty: 1, costPerUnit: 0, pricePerUnit: 0,
});

const emptyOrderBase = (): Omit<Order, 'id' | 'orderNumber'> => ({
  date: new Date().toISOString().slice(0, 10),
  customer: '', phone: '', address: '',
  items: [emptyItem()],
  shipping: 350, discount: 0,
  payment: '', source: '', status: 'Poručeno', note: '',
});

// ─── Single item row ──────────────────────────────────────────────────────────
const ItemRow: React.FC<{
  item: OrderItem;
  inventory: InventoryItem[];
  onChange: (it: OrderItem) => void;
  onRemove: () => void;
  canRemove: boolean;
  idx: number;
}> = ({ item, inventory, onChange, onRemove, canRemove, idx }) => {
  const set = <K extends keyof OrderItem>(k: K, v: OrderItem[K]) =>
    onChange({ ...item, [k]: v });

  // When picking from inventory, auto-fill fields
  const pickInventory = (id: string) => {
    if (!id) { onChange({ ...item, inventoryId: undefined }); return; }
    const inv = inventory.find(x => x.id === id);
    if (!inv) return;
    const jersey = inventoryLabel(inv);
    const parts  = jersey.split(' ');
    onChange({
      ...item,
      inventoryId:  id,
      jersey,
      team:         parts[0] || '',
      costPerUnit:  inv.costPerUnit,
      pricePerUnit: inv.pricePerUnit,
    });
  };

  const selInv    = inventory.find(x => x.id === item.inventoryId);
  const stockLeft = selInv ? (selInv.stock[item.size] ?? 0) : null;
  const lineProfit = (item.pricePerUnit - item.costPerUnit) * item.qty;
  const lineTotal  = item.pricePerUnit * item.qty;

  return (
    <div className={cx('group relative rounded-xl border p-4 transition',
      'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40',
      'hover:border-brand-300 dark:hover:border-brand-600')}>
      {/* Row header */}
      <div className="mb-3 flex items-center justify-between">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">{idx + 1}</span>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Ukupno: <b className="text-slate-800 dark:text-slate-200">{fmtRsd(lineTotal)}</b></span>
          <span className={lineProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
            Profit: <b>{fmtRsd(lineProfit)}</b>
          </span>
          {canRemove && (
            <button onClick={onRemove} title="Ukloni stavku"
              className="ml-1 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Inventory quick-pick */}
      <div className="mb-3">
        <Label>Sa stanja (brz unos)</Label>
        <Select value={item.inventoryId ?? ''} onChange={e => pickInventory(e.target.value)}
          className="h-9 text-xs">
          <option value="">— ručni unos —</option>
          {inventory.map(it => {
            const tot = SIZES.reduce((a, s) => a + (it.stock[s] || 0), 0);
            return (
              <option key={it.id} value={it.id}>
                {inventoryLabel(it)} ({tot} kom)
              </option>
            );
          })}
        </Select>
        {selInv && (
          <p className="mt-1 text-[11px] text-slate-500">
            Stanje za {item.size}:{' '}
            <span className={stockLeft === 0 ? 'font-bold text-rose-500' : 'font-bold text-emerald-600'}>
              {stockLeft} kom
            </span>
            {stockLeft !== null && item.qty > stockLeft && (
              <span className="ml-2 text-amber-500"><AlertTriangle className="inline h-3 w-3" /> nedovoljno na stanju</span>
            )}
          </p>
        )}
      </div>

      {/* Item fields grid */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Label>Dres (naziv)</Label>
          <Input value={item.jersey} placeholder="Brazil Home Player L"
            onChange={e => set('jersey', e.target.value)} className="h-9 text-sm" />
        </div>
        <div>
          <Label>Tim</Label>
          <Input value={item.team} placeholder="Brazil"
            onChange={e => set('team', e.target.value)} className="h-9 text-sm" />
        </div>
        <div>
          <Label>Veličina</Label>
          <Select value={item.size} onChange={e => set('size', e.target.value as Size)} className="h-9 text-sm">
            {SIZES.map(s => <option key={s}>{s}</option>)}
          </Select>
        </div>
        <div>
          <Label>Tip</Label>
          <Select value={item.type} onChange={e => set('type', e.target.value as OrderItem['type'])} className="h-9 text-sm">
            <option>Home</option><option>Away</option><option>Third</option>
          </Select>
        </div>
        <div>
          <Label>Izdanje</Label>
          <Select value={item.edition} onChange={e => set('edition', e.target.value as OrderItem['edition'])} className="h-9 text-sm">
            <option>Fan</option><option>Player</option>
          </Select>
        </div>
        <div>
          <Label>Količina</Label>
          <Input type="number" min={1} value={item.qty}
            onChange={e => set('qty', Math.max(1, parseInt(e.target.value) || 1))} className="h-9 text-sm text-center font-bold" />
        </div>
        <div>
          <Label>Nabavna (RSD)</Label>
          <Input type="number" min={0} value={item.costPerUnit}
            onChange={e => set('costPerUnit', parseFloat(e.target.value) || 0)} className="h-9 text-sm" />
        </div>
        <div>
          <Label>Prodajna (RSD)</Label>
          <Input type="number" min={0} value={item.pricePerUnit}
            onChange={e => set('pricePerUnit', parseFloat(e.target.value) || 0)} className="h-9 text-sm font-semibold" />
        </div>
        {/* Per-unit summary */}
        <div className="flex items-end pb-0.5 lg:col-span-4">
          <p className="text-xs text-slate-400">
            {item.qty} × {fmtRsd(item.pricePerUnit)} = <b className="text-slate-700 dark:text-slate-200">{fmtRsd(lineTotal)}</b>
            &nbsp;·&nbsp; marža: <b>{item.pricePerUnit > 0 ? ((item.pricePerUnit - item.costPerUnit) / item.pricePerUnit * 100).toFixed(0) : 0}%</b>
          </p>
        </div>
      </div>
    </div>
  );
};

// ─── Order summary strip ──────────────────────────────────────────────────────
const OrderSummary: React.FC<{
  items: OrderItem[]; shipping: number; discount: number;
  onShipping: (v: number) => void; onDiscount: (v: number) => void;
}> = ({ items, shipping, discount, onShipping, onDiscount }) => {
  const c = useMemo(() => calcOrder({ items, shipping, discount }), [items, shipping, discount]);
  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-4 dark:border-brand-800/50 dark:bg-brand-950/30">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">Rekapitulacija ordera</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
          <div className="text-[11px] text-slate-500">Ukupno artikala</div>
          <div className="text-xl font-bold text-slate-900 dark:text-white">{c.totalQty}</div>
        </div>
        <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
          <div className="text-[11px] text-slate-500">Vrednost dresova</div>
          <div className="text-xl font-bold text-slate-900 dark:text-white">{fmtRsd(c.subtotal)}</div>
        </div>
        <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
          <div className="text-[11px] text-slate-500">Ukupno za naplatu</div>
          <div className="text-xl font-bold text-brand-600 dark:text-brand-300">{fmtRsd(c.gross)}</div>
        </div>
        <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
          <div className="text-[11px] text-slate-500">Profit</div>
          <div className={cx('text-xl font-bold', c.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600')}>
            {fmtRsd(c.profit)}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Label className="mb-0 whitespace-nowrap">Poštarina</Label>
          <Input type="number" min={0} value={shipping} className="h-8 w-32 text-sm"
            onChange={e => onShipping(parseFloat(e.target.value) || 0)} />
        </div>
        <div className="flex items-center gap-2">
          <Label className="mb-0 whitespace-nowrap">Popust</Label>
          <Input type="number" min={0} value={discount} className="h-8 w-32 text-sm"
            onChange={e => onDiscount(parseFloat(e.target.value) || 0)} />
        </div>
        {c.totalQty > 0 && (
          <p className="ml-auto self-center text-xs text-slate-500">
            Margin: <b>{c.margin.toFixed(1)}%</b> · Nabavna: <b>{fmtRsd(c.totalCost)}</b>
          </p>
        )}
      </div>
    </div>
  );
};

// ─── Main OrderForm component ─────────────────────────────────────────────────
export const OrderForm: React.FC<{
  initial?: Order;
  inventory: InventoryItem[];
  settings: Settings;
  onSubmit: (o: Omit<Order, 'id' | 'orderNumber'> | Order) => void;
  onCancel: () => void;
}> = ({ initial, inventory, settings, onSubmit, onCancel }) => {
  const [f, setF] = useState<Omit<Order, 'id' | 'orderNumber'>>(
    initial ?? emptyOrderBase()
  );
  const [detailsOpen, setDetailsOpen] = useState(!initial);

  const setField = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF(p => ({ ...p, [k]: v }));

  const updateItem = useCallback((idx: number, it: OrderItem) =>
    setF(p => { const items = [...p.items]; items[idx] = it; return { ...p, items }; }), []);
  const addItem = () =>
    setF(p => ({ ...p, items: [...p.items, emptyItem()] }));
  const removeItem = (idx: number) =>
    setF(p => ({ ...p, items: p.items.filter((_, i) => i !== idx) }));

  const submit = () => {
    if (!f.customer.trim()) return;
    if (f.items.length === 0) return;
    onSubmit(initial ? { ...f, id: initial.id, orderNumber: initial.orderNumber } : f);
  };

  return (
    <div className="flex flex-col">
      {/* ── Scrollable upper section: kupac + stavke ── */}
      <div className="space-y-5">

      {/* ── Customer + meta ── */}
      <div>
        <button type="button" onClick={() => setDetailsOpen(v => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200">
          <span>Podaci o kupcu i narudžbini</span>
          {detailsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {detailsOpen && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Label>Kupac *</Label>
              <Input value={f.customer} placeholder="Ime i prezime" autoFocus
                onChange={e => setField('customer', e.target.value)} />
            </div>
            <div>
              <Label>Telefon</Label>
              <Input value={f.phone ?? ''} placeholder="+381 6x xxx xxxx"
                onChange={e => setField('phone', e.target.value)} />
            </div>
            <div>
              <Label>Adresa dostave</Label>
              <Input value={f.address ?? ''} placeholder="Ulica, grad"
                onChange={e => setField('address', e.target.value)} />
            </div>
            <div>
              <Label>Datum</Label>
              <Input type="date" value={f.date} onChange={e => setField('date', e.target.value)} />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={f.status} onChange={e => setField('status', e.target.value as OrderStatus)}>
                {ORDER_STATUSES.map(s => <option key={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <Label>Način plaćanja</Label>
              <Combobox value={f.payment} options={settings.payments}
                placeholder="Unesi način plaćanja" onChange={v => setField('payment', v)} />
            </div>
            <div>
              <Label>Izvor / kako te je pronašao</Label>
              <Combobox value={f.source} options={settings.sources}
                placeholder="Unesi izvor" onChange={v => setField('source', v)} />
            </div>
            <div className="lg:col-span-2">
              <Label>Napomena</Label>
              <Input value={f.note} placeholder="Opciono"
                onChange={e => setField('note', e.target.value)} />
            </div>
          </div>
        )}
      </div>

      {/* ── Items ── */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            <Package className="mr-1.5 inline h-4 w-4 text-brand-500" />
            Stavke ({f.items.length})
          </p>
          <Button variant="outline" size="sm" onClick={addItem}>
            <Plus className="h-3.5 w-3.5" /> Dodaj dres
          </Button>
        </div>
        <div className="space-y-3">
          {f.items.map((it, idx) => (
            <ItemRow key={it.id} idx={idx} item={it} inventory={inventory}
              onChange={updated => updateItem(idx, updated)}
              onRemove={() => removeItem(idx)}
              canRemove={f.items.length > 1} />
          ))}
        </div>
      </div>

      </div>{/* end space-y-5 scrollable */}

      {/* ── Sticky footer: summary + actions ── */}
      <div className="sticky bottom-0 mt-4 rounded-b-2xl bg-white pt-2 dark:bg-slate-900">
        <OrderSummary
          items={f.items} shipping={f.shipping} discount={f.discount}
          onShipping={v => setField('shipping', v)}
          onDiscount={v => setField('discount', v)} />
        <div className="flex justify-end gap-2 border-t border-slate-200 py-4 dark:border-slate-800">
          <Button variant="outline" onClick={onCancel}>Otkaži</Button>
          <Button size="lg" onClick={submit}>
            {initial ? 'Sačuvaj izmene' : '✓ Kreiraj order'}
          </Button>
        </div>
      </div>
    </div>
  );
};
