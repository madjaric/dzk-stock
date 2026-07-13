import type { Order, OrderItem, InventoryItem, Settings, OrderStatus, Size } from '../types';
import { DEFAULT_PAYMENTS, DEFAULT_SOURCES, emptyStock } from '../types';

const ORDERS_KEY    = 'dz_orders_v2';
const INVENTORY_KEY = 'dz_inventory_v1';
const SETTINGS_KEY  = 'dz_settings_v2';
// old key from previous version
const LEGACY_SALES_KEY = 'dz_sales_v1';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ─── Settings ─────────────────────────────────────────────────────────────────
const defaultSettings = (): Settings => ({
  theme: window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  payments: DEFAULT_PAYMENTS,
  sources: DEFAULT_SOURCES,
  nextOrderNumber: 100,
});

export const loadSettings = (): Settings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...defaultSettings(), ...JSON.parse(raw) };
  } catch { /* */ }
  return defaultSettings();
};
export const saveSettings = (s: Settings) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));

// ─── Inventory ────────────────────────────────────────────────────────────────
export const loadInventory = (): InventoryItem[] => {
  try {
    const raw = localStorage.getItem(INVENTORY_KEY);
    if (raw) return JSON.parse(raw) as InventoryItem[];
  } catch { /* */ }
  return seedInventory();
};
export const saveInventory = (items: InventoryItem[]) =>
  localStorage.setItem(INVENTORY_KEY, JSON.stringify(items));

// ─── Orders ───────────────────────────────────────────────────────────────────
export const loadOrders = (): Order[] => {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (raw) return JSON.parse(raw) as Order[];
  } catch { /* */ }
  // Try migrating legacy sales
  try {
    const legacy = localStorage.getItem(LEGACY_SALES_KEY);
    if (legacy) {
      const migrated = migrateLegacySales(JSON.parse(legacy));
      if (migrated.length) return migrated;
    }
  } catch { /* */ }
  return seedOrders();
};
export const saveOrders = (orders: Order[]) =>
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));

// ─── Migration from old single-sale model ─────────────────────────────────────
interface LegacySale {
  id: string; date: string; customer: string; jersey: string; size: string;
  cost: number; price: number; shipping: number; other: number;
  status: string; payment?: string; source?: string; note?: string;
}

function migrateLegacySales(sales: LegacySale[]): Order[] {
  return sales.map((s, i) => {
    const item: OrderItem = {
      id: uid(),
      jersey: s.jersey,
      team: s.jersey.split(' ')[0] || s.jersey,
      type: 'Home',
      edition: 'Fan',
      size: (s.size || 'M') as Size,
      qty: 1,
      // Old model was in EUR — convert at ~117 rate to RSD
      costPerUnit:  Math.round(s.cost * 117),
      pricePerUnit: Math.round(s.price * 117),
    };
    const order: Order = {
      id: uid(),
      orderNumber: 100 + i,
      date: s.date,
      customer: s.customer,
      items: [item],
      shipping: Math.round(s.shipping * 117),
      discount: 0,
      payment: s.payment || '',
      source:  s.source  || '',
      status: s.status as OrderStatus,
      note: s.note || '',
    };
    return order;
  });
}

// ─── Seed data ────────────────────────────────────────────────────────────────
function seedInventory(): InventoryItem[] {
  const mk = (model: string, variant: string, season: string, cost: number, price: number, st: Partial<Record<Size, number>>): InventoryItem =>
    ({ id: uid(), model, variant, season, costPerUnit: cost, pricePerUnit: price, stock: { ...emptyStock(), ...st } });
  return [
    mk('Argentina', 'Messi Gost', '24/25', 1900, 4400, { M: 3, L: 2, XL: 1 }),
    mk('Argentina', 'Messi Home', '24/25', 1900, 4400, { M: 3, L: 2, XL: 1 }),
    mk('Real Madrid', 'Home', '25/26',     2100, 4700, { S: 1, M: 4, L: 3, XL: 2 }),
    mk('Liverpool',   'Home', '25/26',     2200, 4900, { M: 2, L: 4, XL: 2 }),
    mk('Barcelona',   'Away', '25/26',     2000, 4300, { S: 2, M: 3, L: 1 }),
    mk('Brazil',      'Home Player', '24/25', 2500, 5800, { M: 3, L: 4, XL: 2 }),
    mk('Japan',       'Home Fan',    '24/25', 1800, 4100, { S: 1, M: 2, L: 3, XL: 1 }),
  ];
}

function seedOrders(): Order[] {
  const now = new Date();
  const d = (mo: number, day: number) =>
    new Date(now.getFullYear(), now.getMonth() - mo, day).toISOString().slice(0, 10);

  const mkItem = (jersey: string, team: string, type: OrderItem['type'], ed: OrderItem['edition'],
    size: Size, qty: number, cost: number, price: number): OrderItem =>
    ({ id: uid(), jersey, team, type, edition: ed, size, qty, costPerUnit: cost, pricePerUnit: price });

  const mkOrder = (num: number, date: string, customer: string, items: OrderItem[],
    shipping: number, discount: number, payment: string, source: string,
    status: OrderStatus, note = ''): Order =>
    ({ id: uid(), orderNumber: num, date, customer, items, shipping, discount, payment, source, status, note });

  return [
    mkOrder(124, d(0, 3), 'Marko Petrović', [
      mkItem('Brazil Home Player L', 'Brazil', 'Home', 'Player', 'L', 2, 2500, 5800),
      mkItem('Argentina Away Fan M', 'Argentina', 'Away', 'Fan',  'M', 1, 1900, 4400),
      mkItem('Japan Home Fan XL',    'Japan',     'Home', 'Fan',  'XL',1, 1800, 4100),
    ], 500, 0, 'Pouzećem', 'Instagram', 'Poslato'),

    mkOrder(123, d(0, 7), 'Ana Jovanović', [
      mkItem('Barcelona Away Fan M', 'Barcelona', 'Away', 'Fan', 'M', 1, 2000, 4300),
      mkItem('PSG Home Fan L',       'PSG',       'Home', 'Fan', 'L', 1, 2300, 5100),
    ], 350, 200, 'Uplata na račun', 'Facebook', 'Isporučeno', 'Poklon za rodjendžan'),

    mkOrder(122, d(0, 12), 'Stefan Nikolić', [
      mkItem('Liverpool Home Fan XL', 'Liverpool', 'Home', 'Fan', 'XL', 3, 2200, 4900),
    ], 0, 0, 'Keš', 'Kupujem prodajem', 'Poručeno', 'Lično preuzimanje'),

    mkOrder(121, d(1, 5), 'Jelena Đorđević', [
      mkItem('Real Madrid Home Fan S',  'Real Madrid', 'Home', 'Fan',    'S', 1, 2100, 4700),
      mkItem('Real Madrid Home Player M','Real Madrid','Home', 'Player', 'M', 1, 2100, 5500),
    ], 500, 500, 'Pouzećem', 'Instagram', 'Isporučeno'),

    mkOrder(120, d(1, 18), 'Nikola Ilić', [
      mkItem('Argentina Messi Home M', 'Argentina', 'Home', 'Fan', 'M', 2, 1900, 4400),
    ], 350, 0, 'Pouzećem', 'Facebook', 'Isporučeno'),

    mkOrder(119, d(1, 22), 'Milica Pavlović', [
      mkItem('PSG Home Fan L', 'PSG', 'Home', 'Fan', 'L', 1, 2300, 5100),
    ], 350, 0, 'Uplata na račun', 'Kupujem prodajem', 'Otkazano', 'Kupac odustao'),

    mkOrder(118, d(2, 9), 'Aleksa Marković', [
      mkItem('Liverpool Home Fan L',    'Liverpool', 'Home', 'Fan', 'L',  2, 2200, 4900),
      mkItem('Liverpool Away Fan M',    'Liverpool', 'Away', 'Fan', 'M',  1, 2100, 4600),
    ], 500, 300, 'Keš', 'Preporuka', 'Isporučeno'),

    mkOrder(117, d(2, 14), 'Tijana Lukić', [
      mkItem('Barcelona Away Fan M',  'Barcelona', 'Away', 'Fan', 'M', 1, 2000, 4300),
      mkItem('Brazil Home Player XL', 'Brazil',    'Home', 'Player','XL',1, 2500, 5800),
    ], 500, 0, 'Pouzećem', 'TikTok', 'Isporučeno'),

    mkOrder(116, d(3, 11), 'Sara Ristić', [
      mkItem('Argentina Messi Gost S', 'Argentina', 'Away', 'Fan', 'S', 1, 1900, 4400),
    ], 350, 0, 'Uplata na račun', 'Facebook', 'Isporučeno'),

    mkOrder(115, d(3, 20), 'Vuk Stanković', [
      mkItem('Real Madrid Home Fan XL',  'Real Madrid', 'Home', 'Fan',   'XL', 1, 2100, 4700),
      mkItem('Real Madrid Away Player M','Real Madrid', 'Away', 'Player','M',  1, 2100, 5500),
      mkItem('Japan Home Fan L',         'Japan',       'Home', 'Fan',   'L',  2, 1800, 4100),
    ], 500, 500, 'Pouzećem', 'Instagram', 'Isporučeno'),
  ];
}
