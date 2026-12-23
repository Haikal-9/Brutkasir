// store/bestseller.ts — menu terlaris, dihitung dari transaksi 7 hari terakhir (termasuk hari ini).
// Dipakai halaman Beranda (filter Best Seller) dan halaman Produk (kartu BEST SELLER).
// Dihitung dari 7 hari terakhir, bukan sepanjang masa, supaya peringkatnya ikut bergeser
// saat ada penjualan baru.

import { useMemo } from "react";
import type { Product } from "./products";
import { useTransactions } from "./transactions";

export type BestSeller = { id: string; name: string; qty: number };

// Jumlah menu yang dianggap best seller
export const BEST_SELLER_COUNT = 3;
// Berapa hari ke belakang yang dihitung (termasuk hari ini)
export const BEST_SELLER_DAYS = 7;

// Urutan dari yang paling banyak terjual. Menu yang sudah dihapus tidak ikut dihitung.
export function useBestSellers(
  products: Product[],
  limit = BEST_SELLER_COUNT,
): BestSeller[] {
  const transactions = useTransactions();
  return useMemo(() => {
    const now = new Date();
    const since = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - (BEST_SELLER_DAYS - 1),
    ).getTime();
    const alive = new Set(products.map((p) => p.id));
    const tally = new Map<string, BestSeller>();
    for (const t of transactions) {
      if (new Date(t.time).getTime() < since) continue;
      for (const l of t.items) {
        if (!alive.has(l.id)) continue;
        const cur = tally.get(l.id);
        if (cur) cur.qty += l.qty;
        else tally.set(l.id, { id: l.id, name: l.name, qty: l.qty });
      }
    }
    return [...tally.values()]
      .sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name))
      .slice(0, limit);
  }, [transactions, products, limit]);
}
