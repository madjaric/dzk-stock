// ─── Veličine ─────────────────────────────────────────────────────────────────
export type Size = 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'Kids';
export const SIZES: Size[] = ['S', 'M', 'L', 'XL', 'XXL', 'Kids'];

// ─── Status ordera ────────────────────────────────────────────────────────────
export type OrderStatus = 'Poručeno' | 'Poslato' | 'Isporučeno' | 'Otkazano';
export const ORDER_STATUSES: OrderStatus[] = ['Poručeno', 'Poslato', 'Isporučeno', 'Otkazano'];

// ─── Stavka u orderu ──────────────────────────────────────────────────────────
export interface OrderItem {
  id: string;
  jersey: string;      // pun naziv: "Brazil Home Player L" ili slobodan unos
  team: string;        // npr. Brazil
  type: 'Home' | 'Away' | 'Third';
  edition: 'Fan' | 'Player';
  size: Size;
  qty: number;
  costPerUnit: number;   // nabavna po komadu (RSD)
  pricePerUnit: number;  // prodajna po komadu (RSD)
  inventoryId?: string;  // veza ka inventory stavci (za auto-skidanje)
}

// ─── Order ────────────────────────────────────────────────────────────────────
export interface Order {
  id: string;
  orderNumber: number;   // sekvencijalni #
  date: string;          // YYYY-MM-DD
  customer: string;
  phone?: string;
  address?: string;
  items: OrderItem[];
  shipping: number;      // poštarina (RSD)
  discount: number;      // popust (RSD)
  payment: string;
  source: string;
  status: OrderStatus;
  note: string;
}

// ─── Inventory ────────────────────────────────────────────────────────────────
export interface InventoryItem {
  id: string;
  model: string;    // npr. Argentina
  variant: string;  // npr. Messi Gost / Home Fan
  season: string;   // npr. 24/25
  costPerUnit: number;   // nabavna (RSD)
  pricePerUnit: number;  // prodajna (RSD)
  stock: Record<Size, number>;
}

// ─── Settings ─────────────────────────────────────────────────────────────────
export interface Settings {
  theme: 'light' | 'dark';
  payments: string[];
  sources: string[];
  nextOrderNumber: number;
}

// ─── Konstante / helper defaults ──────────────────────────────────────────────
export const DEFAULT_PAYMENTS = ['Pouzećem', 'Uplata na račun', 'Keš', 'PayPal', 'IPS / QR'];
export const DEFAULT_SOURCES  = ['Facebook', 'Kupujem prodajem', 'Instagram', 'Preporuka', 'TikTok', 'Sajt'];

export const emptyStock = (): Record<Size, number> =>
  ({ S: 0, M: 0, L: 0, XL: 0, XXL: 0, Kids: 0 });

export const totalStock = (it: InventoryItem) =>
  SIZES.reduce((a, s) => a + (it.stock[s] || 0), 0);

export const inventoryLabel = (it: InventoryItem) =>
  [it.model, it.variant, it.season].filter(Boolean).join(' ');

// ─── Kalkulacije ──────────────────────────────────────────────────────────────
export const itemRevenue = (it: OrderItem) => it.pricePerUnit * it.qty;
export const itemCost    = (it: OrderItem) => it.costPerUnit  * it.qty;
export const itemProfit  = (it: OrderItem) => itemRevenue(it) - itemCost(it);

export interface OrderCalc {
  totalQty: number;
  subtotal: number;     // suma pricePerUnit × qty (bez poštarine)
  totalCost: number;    // suma costPerUnit × qty (nabavna)
  gross: number;        // subtotal + shipping - discount (ukupno za naplatu od kupca)
  profit: number;       // subtotal - discount - totalCost (poštarina je pass-through, neutralna za profit)
  margin: number;       // profit / subtotal × 100
}

export const calcOrder = (o: Pick<Order, 'items' | 'shipping' | 'discount'>): OrderCalc => {
  const totalQty  = o.items.reduce((a, it) => a + it.qty, 0);
  const subtotal  = o.items.reduce((a, it) => a + itemRevenue(it), 0);
  const totalCost = o.items.reduce((a, it) => a + itemCost(it), 0);
  const gross     = subtotal + (o.shipping || 0) - (o.discount || 0);
  // Poštarina je trošak koji se 1:1 prenosi kuriru — neutralna za profit
  // Popust smanjuje profit direktno
  const profit    = subtotal - (o.discount || 0) - totalCost;
  const margin    = subtotal > 0 ? (profit / subtotal) * 100 : 0;
  return { totalQty, subtotal, totalCost, gross, profit, margin };
};
