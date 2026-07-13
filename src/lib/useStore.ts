import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Order, OrderItem, InventoryItem, Settings, Size } from '../types';
import {
  loadOrders, saveOrders, loadInventory, saveInventory,
  loadSettings, saveSettings, uid,
} from './storage';

// Adjust inventory stock for all items in an order
const applyStock = (
  inv: InventoryItem[],
  items: OrderItem[],
  delta: number   // -1 = sell, +1 = restore
): InventoryItem[] => {
  let next = inv;
  items.forEach(it => {
    if (!it.inventoryId) return;
    next = next.map(inv_item => {
      if (inv_item.id !== it.inventoryId) return inv_item;
      const sz  = it.size as Size;
      const cur = inv_item.stock[sz] ?? 0;
      return { ...inv_item, stock: { ...inv_item.stock, [sz]: Math.max(0, cur + delta * it.qty) } };
    });
  });
  return next;
};

const occupies = (o: Pick<Order, 'status'>) => o.status !== 'Otkazano';

export function useStore() {
  const [orders,    setOrders]    = useState<Order[]>(() => loadOrders());
  const [inventory, setInventory] = useState<InventoryItem[]>(() => loadInventory());
  const [settings,  setSettings]  = useState<Settings>(() => loadSettings());

  useEffect(() => saveOrders(orders),       [orders]);
  useEffect(() => saveInventory(inventory), [inventory]);
  useEffect(() => saveSettings(settings),   [settings]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Remember new payment / source values
  const rememberMeta = useCallback((payment?: string, source?: string) => {
    setSettings(s => {
      let n = s;
      if (payment && !s.payments.includes(payment))
        n = { ...n, payments: [...n.payments, payment] };
      if (source && !n.sources.includes(source))
        n = { ...n, sources: [...n.sources, source] };
      return n;
    });
  }, []);

  // ── Orders ────────────────────────────────────────────────────────────────
  const addOrder = useCallback((o: Omit<Order, 'id' | 'orderNumber'>) => {
    setSettings(s => {
      const orderNumber = s.nextOrderNumber;
      const order: Order = { ...o, id: uid(), orderNumber };
      setOrders(prev => [order, ...prev]);
      if (occupies(order))
        setInventory(inv => applyStock(inv, order.items, -1));
      rememberMeta(order.payment, order.source);
      return { ...s, nextOrderNumber: s.nextOrderNumber + 1 };
    });
  }, [rememberMeta]);

  const updateOrder = useCallback((next: Order) => {
    setOrders(prev => {
      const old = prev.find(x => x.id === next.id);
      if (old) {
        setInventory(inv => {
          let v = inv;
          if (occupies(old))  v = applyStock(v, old.items,  +1);
          if (occupies(next)) v = applyStock(v, next.items, -1);
          return v;
        });
      }
      return prev.map(x => x.id === next.id ? next : x);
    });
    rememberMeta(next.payment, next.source);
  }, [rememberMeta]);

  const deleteOrder = useCallback((id: string) => {
    setOrders(prev => {
      const old = prev.find(x => x.id === id);
      if (old && occupies(old))
        setInventory(inv => applyStock(inv, old.items, +1));
      return prev.filter(x => x.id !== id);
    });
  }, []);

  const mergeImported = useCallback((rows: Order[]) =>
    setOrders(prev => [...rows, ...prev]), []);

  // ── Inventory ─────────────────────────────────────────────────────────────
  const addInventory = useCallback((it: Omit<InventoryItem, 'id'>) =>
    setInventory(prev => [{ ...it, id: uid() }, ...prev]), []);
  const updateInventory = useCallback((it: InventoryItem) =>
    setInventory(prev => prev.map(x => x.id === it.id ? it : x)), []);
  const deleteInventory = useCallback((id: string) =>
    setInventory(prev => prev.filter(x => x.id !== id)), []);

  const toggleTheme = useCallback(() =>
    setSettings(s => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' })), []);

  return useMemo(() => ({
    orders, inventory, settings, setSettings,
    addOrder, updateOrder, deleteOrder, mergeImported,
    addInventory, updateInventory, deleteInventory,
    toggleTheme,
  }), [orders, inventory, settings,
       addOrder, updateOrder, deleteOrder, mergeImported,
       addInventory, updateInventory, deleteInventory, toggleTheme]);
}
