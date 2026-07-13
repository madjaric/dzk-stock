import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Order, OrderItem, OrderStatus, Size } from '../types';
import { ORDER_STATUSES, calcOrder } from '../types';
import { uid } from './storage';
import { fmtRsd } from './format';
import { computeTotals, topJerseys } from './analytics';

// ─── Excel export ─────────────────────────────────────────────────────────────
export const exportXlsx = (orders: Order[]) => {
  const rows: Record<string, unknown>[] = [];
  orders.forEach(o => {
    const c = calcOrder(o);
    o.items.forEach(it => {
      rows.push({
        'Br. ordera':    o.orderNumber,
        'Datum':         o.date,
        'Kupac':         o.customer,
        'Dres':          it.jersey,
        'Tim':           it.team,
        'Tip':           it.type,
        'Izdanje':       it.edition,
        'Veličina':      it.size,
        'Količina':      it.qty,
        'Nabavna (RSD)': it.costPerUnit,
        'Prodajna (RSD)':it.pricePerUnit,
        'Poštarina (RSD)': o.shipping,
        'Popust (RSD)':  o.discount,
        'Profit stavke (RSD)': Math.round((it.pricePerUnit - it.costPerUnit) * it.qty),
        'Ukupno ordera (RSD)': Math.round(c.gross),
        'Profit ordera (RSD)': Math.round(c.profit),
        'Status':        o.status,
        'Plaćanje':      o.payment,
        'Izvor':         o.source,
        'Napomena':      o.note,
      });
    });
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = Object.keys(rows[0] ?? {}).map(h => ({ wch: Math.max(h.length + 2, 12) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Porudžbine');
  XLSX.writeFile(wb, `dreszakes-${new Date().toISOString().slice(0, 10)}.xlsx`);
};

// ─── Excel import (flat format, one row per order item) ───────────────────────
const pick = (r: Record<string, unknown>, keys: string[]): unknown => {
  for (const k of Object.keys(r)) {
    const norm = k.toLowerCase().replace(/\s|č|ć|š|đ|ž/g, c =>
      ({ č:'c',ć:'c',š:'s',đ:'d',ž:'z' }[c] ?? ''));
    if (keys.some(t => norm.includes(t))) return r[k];
  }
  return '';
};
const num = (v: unknown) => { const n = parseFloat(String(v ?? '').replace(',','.')); return isFinite(n) ? n : 0; };
const asStatus = (v: unknown): OrderStatus => {
  const s = String(v ?? '').trim();
  return (ORDER_STATUSES as string[]).includes(s) ? s as OrderStatus : 'Poručeno';
};

export const importXlsx = async (file: File): Promise<Order[]> => {
  const buf = await file.arrayBuffer();
  const wb  = XLSX.read(buf, { type: 'array' });
  const ws  = wb.Sheets[wb.SheetNames[0]];
  const flat = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });

  // Group by order number if present, else treat each row as separate order
  const groups = new Map<string, Record<string, unknown>[]>();
  flat.forEach(r => {
    const key = String(pick(r, ['broj', 'order', 'br']) || uid());
    const arr = groups.get(key) ?? [];
    arr.push(r);
    groups.set(key, arr);
  });

  let num2 = 200;
  const orders: Order[] = [];
  groups.forEach(rows => {
    const first = rows[0];
    let date = String(pick(first, ['datum','date']) || '').trim();
    if (/^\d{2}\.\d{2}\.\d{4}/.test(date)) {
      const [dd, mm, yyyy] = date.split('.'); date = `${yyyy}-${mm.padStart(2,'0')}-${dd.padStart(2,'0')}`;
    }
    if (!date) date = new Date().toISOString().slice(0, 10);

    const items: OrderItem[] = rows.map(r => ({
      id:           uid(),
      jersey:       String(pick(r, ['dres','jersey','model']) || '').trim(),
      team:         String(pick(r, ['tim','team']) || '').trim(),
      type:         (String(pick(r, ['tip','type']) || 'Home') as OrderItem['type']),
      edition:      (String(pick(r, ['izdanje','edition']) || 'Fan') as OrderItem['edition']),
      size:         (String(pick(r, ['velicina','vel','size']) || 'M') as Size),
      qty:          Math.max(1, Math.round(num(pick(r, ['kolicina','kol','qty','quantity'])))),
      costPerUnit:  Math.round(num(pick(r, ['nabavna','cost']))),
      pricePerUnit: Math.round(num(pick(r, ['prodajna','price','cena']))),
    })).filter(it => it.jersey || it.team);

    if (!items.length) return;

    orders.push({
      id:          uid(),
      orderNumber: num2++,
      date,
      customer:    String(pick(first, ['kupac','customer']) || '').trim(),
      items,
      shipping:    Math.round(num(pick(first, ['postarina','shipping']))),
      discount:    Math.round(num(pick(first, ['popust','discount']))),
      payment:     String(pick(first, ['placanje','payment']) || '').trim(),
      source:      String(pick(first, ['izvor','source']) || '').trim(),
      status:      asStatus(pick(first, ['status'])),
      note:        String(pick(first, ['napomena','note']) || '').trim(),
    });
  });
  return orders;
};

// ─── PDF report ───────────────────────────────────────────────────────────────
export const exportPdf = (orders: Order[]) => {
  const t   = computeTotals(orders);
  const top = topJerseys(orders, 5);
  const doc = new jsPDF();
  const today = new Date().toLocaleDateString('sr-Latn-RS');

  doc.setFontSize(20); doc.setTextColor(33, 89, 219);
  doc.text('DresZaKes — Izvestaj o prodaji', 14, 20);
  doc.setFontSize(10); doc.setTextColor(120);
  doc.text(`Generisano: ${today}`, 14, 27);

  doc.setFontSize(13); doc.setTextColor(20);
  doc.text('Pregled', 14, 40);
  autoTable(doc, {
    startY: 44,
    head: [['Metrika', 'Vrednost']],
    body: [
      ['Broj ordera',          String(t.totalOrders)],
      ['Prodatih dresova',     String(t.totalDresses)],
      ['Ukupan promet',        fmtRsd(t.totalRevenue)],
      ['Ukupan profit',        fmtRsd(t.totalProfit)],
      ['Prosecna vrednost ordera', fmtRsd(t.avgOrderValue)],
      ['Prosecno artikala/order',  t.avgItemsPerOrder.toFixed(1)],
    ],
    headStyles: { fillColor: [33, 89, 219] },
    styles: { fontSize: 10 },
  });

  // @ts-expect-error injected by jspdf-autotable
  const y = (doc.lastAutoTable.finalY as number) + 10;
  doc.setFontSize(13); doc.text('Najprodavaniji modeli', 14, y);
  autoTable(doc, {
    startY: y + 4,
    head: [['#', 'Model', 'Kolicina', 'Profit']],
    body: top.map((r, i) => [String(i + 1), r.name, String(r.qty), fmtRsd(r.profit)]),
    headStyles: { fillColor: [33, 89, 219] },
    styles: { fontSize: 10 },
  });

  doc.save(`izvestaj-${new Date().toISOString().slice(0, 10)}.pdf`);
};
