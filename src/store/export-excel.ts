// store/export-excel.ts — ekspor laporan satu bulan ke file Excel (.xlsx), jalan offline di HP.
// Isi file (satu sheet): untuk tiap hari ada daftar menu yang dipesan hari itu beserta jumlah dan
// subtotalnya, lalu total pemasukan hari itu. Paling bawah ada total pemasukan satu bulan.
// File dibuka lewat menu bagikan HP (simpan ke File, kirim ke WhatsApp, dll).

import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as XLSX from "xlsx";
import type { Transaction } from "./transactions";

export const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const two = (n: number) => String(n).padStart(2, "0");
const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Transaksi di bulan tertentu, urut dari yang paling lama
export function transactionsOfMonth(
  all: Transaction[],
  year: number,
  month: number,
) {
  return all
    .filter((t) => {
      const d = new Date(t.time);
      return d.getFullYear() === year && d.getMonth() === month;
    })
    .sort((a, b) => a.time.localeCompare(b.time));
}

// Mengembalikan jumlah transaksi yang diekspor (0 = bulan kosong, file tidak dibuat)
export async function exportMonthToExcel(
  all: Transaction[],
  year: number,
  month: number,
): Promise<number> {
  const list = transactionsOfMonth(all, year, month);
  if (list.length === 0) return 0;

  // Kelompokkan per tanggal, lalu per menu (menu yang sama dijumlahkan)
  type Line = { name: string; price: number; qty: number };
  const perDay = new Map<number, Map<string, Line>>();
  for (const t of list) {
    const day = new Date(t.time).getDate();
    const menus = perDay.get(day) ?? new Map<string, Line>();
    for (const l of t.items) {
      const key = `${l.name}|${l.price}`;
      const cur = menus.get(key);
      if (cur) cur.qty += l.qty;
      else menus.set(key, { name: l.name, price: l.price, qty: l.qty });
    }
    perDay.set(day, menus);
  }

  const rows: (string | number)[][] = [
    [
      `LAPORAN PENJUALAN AYO NGOPI - ${MONTH_NAMES[month].toUpperCase()} ${year}`,
    ],
    [],
    ["Tanggal", "Menu", "Jumlah", "Harga Satuan (Rp)", "Subtotal (Rp)"],
  ];
  let monthTotal = 0;
  for (const day of [...perDay.keys()].sort((a, b) => a - b)) {
    const date = `${two(day)}/${two(month + 1)}/${year}`;
    let dayTotal = 0;
    const menus = [...perDay.get(day)!.values()].sort((a, b) => b.qty - a.qty);
    for (const m of menus) {
      const sub = m.price * m.qty;
      dayTotal += sub;
      rows.push([date, m.name, m.qty, m.price, sub]);
    }
    rows.push([date, "TOTAL PEMASUKAN HARI INI", "", "", dayTotal]);
    rows.push([]);
    monthTotal += dayTotal;
  }
  rows.push([
    "TOTAL PEMASUKAN",
    `${MONTH_NAMES[month].toUpperCase()} ${year}`,
    "",
    "",
    monthTotal,
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [
    { wch: 14 },
    { wch: 30 },
    { wch: 10 },
    { wch: 20 },
    { wch: 18 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `${MONTH_NAMES[month]} ${year}`);

  // Tulis file ke penyimpanan sementara HP (mendukung API expo-file-system baru dan lama)
  const name = `Laporan-Ayo-Ngopi-${year}-${two(month + 1)}.xlsx`;
  const FS: any = FileSystem;
  let uri: string;
  if (FS.File && FS.Paths) {
    const bytes = new Uint8Array(
      XLSX.write(wb, { bookType: "xlsx", type: "array" }),
    );
    const file = new FS.File(FS.Paths.cache, name);
    if (file.exists) file.delete();
    file.create();
    file.write(bytes);
    uri = file.uri;
  } else {
    const base64 = XLSX.write(wb, { bookType: "xlsx", type: "base64" });
    uri = FS.cacheDirectory + name;
    await FS.writeAsStringAsync(uri, base64, { encoding: "base64" });
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Menu bagikan tidak tersedia di HP ini.");
  }
  await Sharing.shareAsync(uri, {
    mimeType: XLSX_MIME,
    dialogTitle: `Laporan ${MONTH_NAMES[month]} ${year}`,
    UTI: "org.openxmlformats.spreadsheetml.sheet",
  });
  return list.length;
}
