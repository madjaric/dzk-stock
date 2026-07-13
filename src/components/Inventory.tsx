import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, PackageOpen, AlertTriangle } from 'lucide-react';
import type { InventoryItem, Settings } from '../types';
import { SIZES, totalStock, inventoryLabel } from '../types';
import { fmtRsd } from '../lib/format';
import { Button, Card, Input, Label, Modal, cx } from './ui';

// ─── Inventory form ────────────────────────────────────────────────────────────
const emptyItem = (): Omit<InventoryItem, 'id'> => ({
  model: '', variant: '', season: '',
  costPerUnit: 0, pricePerUnit: 0,
  stock: { S: 0, M: 0, L: 0, XL: 0, XXL: 0, Kids: 0 },
});

const InventoryForm: React.FC<{
  initial?: InventoryItem;
  onSubmit: (it: Omit<InventoryItem, 'id'> | InventoryItem) => void;
  onCancel: () => void;
}> = ({ initial, onSubmit, onCancel }) => {
  const [f, setF] = useState<Omit<InventoryItem, 'id'>>(initial ?? emptyItem());
  const set = <K extends keyof InventoryItem>(k: K, v: InventoryItem[K]) => setF(p => ({ ...p, [k]: v }));
  const setStock = (size: string, v: number) =>
    setF(p => ({ ...p, stock: { ...p.stock, [size]: Math.max(0, v) } }));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div><Label>Model / tim</Label><Input value={f.model} onChange={e => set('model', e.target.value)} placeholder="Argentina" /></div>
        <div><Label>Varijanta</Label><Input value={f.variant} onChange={e => set('variant', e.target.value)} placeholder="Messi Gost" /></div>
        <div><Label>Sezona</Label><Input value={f.season} onChange={e => set('season', e.target.value)} placeholder="24/25" /></div>
        <div><Label>Nabavna / kom. (RSD)</Label><Input type="number" step="100" value={f.costPerUnit} onChange={e => set('costPerUnit', parseFloat(e.target.value) || 0)} /></div>
        <div><Label>Prodajna / kom. (RSD)</Label><Input type="number" step="100" value={f.pricePerUnit} onChange={e => set('pricePerUnit', parseFloat(e.target.value) || 0)} /></div>
        <div className="flex items-end pb-1 text-xs text-slate-500">
          Profit / kom: <b className="ml-1 text-emerald-600">{fmtRsd(f.pricePerUnit - f.costPerUnit)}</b>
        </div>
      </div>
      <div>
        <Label>Količina po veličinama</Label>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {SIZES.map(s => (
            <div key={s}>
              <div className="mb-1 text-center text-xs font-bold text-slate-500">{s}</div>
              <Input type="number" min={0} className="text-center" value={f.stock[s]}
                onChange={e => setStock(s, parseInt(e.target.value) || 0)} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>Otkaži</Button>
        <Button onClick={() => { if (!f.model.trim()) return; onSubmit(initial ? { ...f, id: initial.id } : f); }}>
          {initial ? 'Sačuvaj' : 'Dodaj na stanje'}
        </Button>
      </div>
    </div>
  );
};

// ─── Inventory table ──────────────────────────────────────────────────────────
export const Inventory: React.FC<{
  inventory: InventoryItem[]; settings: Settings;
  onAdd: (it: Omit<InventoryItem, 'id'>) => void;
  onUpdate: (it: InventoryItem) => void;
  onDelete: (id: string) => void;
}> = ({ inventory, settings: _s, onAdd, onUpdate, onDelete }) => {
  const [query,     setQuery]     = useState('');
  const [adding,    setAdding]    = useState(false);
  const [editing,   setEditing]   = useState<InventoryItem | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const rows = useMemo(() =>
    inventory.filter(it => inventoryLabel(it).toLowerCase().includes(query.toLowerCase())),
    [inventory, query]);

  const totals = useMemo(() => {
    const pieces   = inventory.reduce((a, it) => a + totalStock(it), 0);
    const value    = inventory.reduce((a, it) => a + totalStock(it) * it.costPerUnit, 0);
    const retail   = inventory.reduce((a, it) => a + totalStock(it) * it.pricePerUnit, 0);
    const outOfStock = inventory.filter(it => totalStock(it) === 0).length;
    return { pieces, value, retail, outOfStock };
  }, [inventory]);

  const stats = [
    { label: 'Komada na stanju', value: String(totals.pieces) },
    { label: 'Vrednost (nabavna)', value: fmtRsd(totals.value) },
    { label: 'Vrednost (prodajna)', value: fmtRsd(totals.retail) },
    { label: 'Rasprodato modela', value: String(totals.outOfStock) },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(s => (
          <Card key={s.label} className="p-4">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.label}</div>
            <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{s.value}</div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="Pretraga modela…" value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          <Button onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> Dodaj na stanje</Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-3 py-3 font-semibold">Model</th>
                {SIZES.map(s => <th key={s} className="px-2 py-3 text-center font-semibold">{s}</th>)}
                <th className="px-3 py-3 text-center font-semibold">Ukupno</th>
                <th className="px-3 py-3 font-semibold">Nabavna</th>
                <th className="px-3 py-3 font-semibold">Prodajna</th>
                <th className="px-3 py-3 font-semibold">Profit/kom</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map(it => {
                const tot = totalStock(it);
                return (
                  <tr key={it.id} className="border-b border-slate-100 transition hover:bg-slate-50/70 dark:border-slate-800/70 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-3">
                      <div className="font-medium text-slate-900 dark:text-white">{inventoryLabel(it)}</div>
                      {tot === 0 && (
                        <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-rose-500">
                          <AlertTriangle className="h-3 w-3" /> rasprodato
                        </span>
                      )}
                    </td>
                    {SIZES.map(s => {
                      const q = it.stock[s] ?? 0;
                      return (
                        <td key={s} className="px-2 py-3 text-center">
                          <span className={cx('inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 text-xs font-semibold',
                            q === 0 ? 'text-slate-300 dark:text-slate-600'
                              : q <= 1 ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300')}>
                            {q}
                          </span>
                        </td>
                      );
                    })}
                    <td className="px-3 py-3 text-center font-bold text-slate-900 dark:text-white">{tot}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{fmtRsd(it.costPerUnit)}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{fmtRsd(it.pricePerUnit)}</td>
                    <td className="px-3 py-3 font-semibold text-emerald-600 dark:text-emerald-400">{fmtRsd(it.pricePerUnit - it.costPerUnit)}</td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => setEditing(it)} aria-label="Izmeni"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => setConfirmId(it.id)} aria-label="Obriši"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={SIZES.length + 6} className="px-3 py-12 text-center text-sm text-slate-400">
                  <PackageOpen className="mx-auto mb-2 h-6 w-6 opacity-50" />
                  Nema artikala na stanju.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={adding} onClose={() => setAdding(false)} title="Dodaj na stanje">
        <InventoryForm onSubmit={it => { onAdd(it as Omit<InventoryItem, 'id'>); setAdding(false); }} onCancel={() => setAdding(false)} />
      </Modal>
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Izmena zaliha">
        {editing && <InventoryForm initial={editing} onSubmit={it => { onUpdate(it as InventoryItem); setEditing(null); }} onCancel={() => setEditing(null)} />}
      </Modal>
      <Modal open={!!confirmId} onClose={() => setConfirmId(null)} title="Brisanje artikla">
        <p className="text-sm text-slate-600 dark:text-slate-300">Obrisati ovaj artikal sa stanja?</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmId(null)}>Otkaži</Button>
          <Button variant="danger" onClick={() => { if (confirmId) onDelete(confirmId); setConfirmId(null); }}>Obriši</Button>
        </div>
      </Modal>
    </div>
  );
};
