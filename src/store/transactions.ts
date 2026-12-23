// store/transactions.ts — penyimpanan transaksi (di memori) yang dipakai bareng semua halaman.
// Halaman Bayar memanggil addTransaction(); halaman Laporan membaca lewat useTransactions().
// Data disimpan permanen di HP (AsyncStorage), dipecah per bulan supaya tetap ringan
// walau transaksinya sudah banyak.

import { useSyncExternalStore } from "react";
import { loadJson, loadMany, removeKey, saveJson, saveRaw } from "./persist";

export type CartLine = { id: string; name: string; price: number; qty: number };

export type PayMethod = "TUNAI" | "TRANSFER" | "QRISH";

export type Transaction = {
  id: number;
  time: string; // ISO, contoh "2026-12-12T14:30:00.000Z"
  items: CartLine[];
  total: number;
  method: PayMethod;
  paid: number; // uang yang diterima (non-tunai = sama dengan total)
  change: number; // kembalian
  sample?: boolean; // true = data contoh untuk mencoba halaman Laporan
};

type NewTransaction = Omit<Transaction, "id" | "time" | "sample">;

const MONTHS_KEY = "ayongopi:trx:months";
const MONTH_PREFIX = "ayongopi:trx:";

let transactions: Transaction[] = [];
let nextId = 1;
let hydrated = false; // simpan ke HP baru boleh setelah data lama selesai dibaca
const savedMonths = new Map<string, string>(); // bulan -> isi yang sudah tersimpan
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function monthKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// Simpan hanya bulan yang isinya berubah
function persist() {
  if (!hydrated) return;
  const groups = new Map<string, Transaction[]>();
  for (const t of transactions) {
    const k = monthKey(t.time);
    const list = groups.get(k);
    if (list) list.push(t);
    else groups.set(k, [t]);
  }
  for (const [k, list] of groups) {
    const json = JSON.stringify(list);
    if (savedMonths.get(k) !== json) {
      savedMonths.set(k, json);
      saveRaw(MONTH_PREFIX + k, json);
    }
  }
  for (const k of [...savedMonths.keys()]) {
    if (!groups.has(k)) {
      savedMonths.delete(k);
      removeKey(MONTH_PREFIX + k);
    }
  }
  saveJson(MONTHS_KEY, [...groups.keys()]);
}

// Baca transaksi yang tersimpan saat aplikasi dibuka
async function hydrate() {
  const months = await loadJson<string[]>(MONTHS_KEY, []);
  const raws = await loadMany(months.map((m) => MONTH_PREFIX + m));
  const all: Transaction[] = [];
  months.forEach((m, i) => {
    const raw = raws[i];
    if (!raw) return;
    try {
      const list = JSON.parse(raw) as Transaction[];
      if (Array.isArray(list)) {
        savedMonths.set(m, raw);
        all.push(...list);
      }
    } catch {
      // bulan yang rusak dilewati
    }
  });
  if (all.length > 0) {
    transactions = all.sort((a, b) => b.time.localeCompare(a.time));
    nextId = transactions.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  }
  hydrated = true;
  emit();
}
hydrate();

export function addTransaction(input: NewTransaction): Transaction {
  const trx: Transaction = {
    ...input,
    items: input.items.map((i) => ({ ...i })),
    id: nextId++,
    time: new Date().toISOString(),
  };
  transactions = [trx, ...transactions]; // array baru supaya halaman yang memakainya ikut update
  persist();
  emit();
  return trx;
}

// ---------- Data contoh (untuk mencoba grafik Laporan) ----------

// Pengacak yang hasilnya selalu sama, jadi data contoh konsisten
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Membuat transaksi acak dari 1 Januari tahun ini sampai kemarin, memakai menu yang ada.
// Stok produk tidak berubah.
export function addSampleTransactions(
  catalog: { id: string; name: string; price: number }[],
) {
  if (catalog.length === 0) return;
  const rand = mulberry32(2026);
  const pick = (n: number) => Math.floor(rand() * n);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = new Date(now.getFullYear(), 0, 1);
  const samples: Transaction[] = [];

  while (day < todayStart) {
    const count = 1 + pick(6); // 1 sampai 6 transaksi per hari
    for (let n = 0; n < count; n++) {
      const pool = [...catalog];
      const lineCount = Math.min(pool.length, 1 + pick(3));
      const items: CartLine[] = [];
      for (let k = 0; k < lineCount; k++) {
        const p = pool.splice(pick(pool.length), 1)[0];
        items.push({
          id: p.id,
          name: p.name,
          price: p.price,
          qty: 1 + pick(3),
        });
      }
      const total = items.reduce((sum, l) => sum + l.price * l.qty, 0);
      const r = rand();
      const method: PayMethod =
        r < 0.6 ? "TUNAI" : r < 0.8 ? "QRISH" : "TRANSFER";
      const paid =
        method === "TUNAI" ? Math.ceil(total / 10000) * 10000 : total;
      const time = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        8 + pick(14),
        pick(60),
      );
      samples.push({
        id: nextId++,
        time: time.toISOString(),
        items,
        total,
        method,
        paid,
        change: paid - total,
        sample: true,
      });
    }
    day.setDate(day.getDate() + 1);
  }

  const real = transactions.filter((t) => !t.sample); // data contoh lama diganti yang baru
  transactions = [...real, ...samples].sort((a, b) =>
    b.time.localeCompare(a.time),
  );
  persist();
  emit();
}

export function clearSampleTransactions() {
  transactions = transactions.filter((t) => !t.sample);
  persist();
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return transactions;
}

export function useTransactions() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
