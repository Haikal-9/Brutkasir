// app/laporan.tsx — Halaman 5: Laporan
// Tab HARI (Senin-Minggu minggu ini), MINGGU (minggu 1-4 bulan ini), BULAN (Jan-Des, 4 bulan per halaman).
// Tap batang di grafik -> omzet, produk terlaris, dan riwayat ikut berubah sesuai pilihan.

import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk";
import {
  SpaceMono_400Regular,
  SpaceMono_700Bold,
} from "@expo-google-fonts/space-mono";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BottomNav } from "../components/bottom-nav";
import {
  BrutalButton,
  C,
  HEADING,
  MONO,
  MONO_REGULAR,
} from "../components/brutal";
import {
  MONTH_NAMES,
  exportMonthToExcel,
  transactionsOfMonth,
} from "../store/export-excel";
import { useProducts } from "../store/products";
import {
  addSampleTransactions,
  clearSampleTransactions,
  useTransactions,
  type Transaction,
} from "../store/transactions";

type Mode = "HARI" | "MINGGU" | "BULAN";
const MODES: Mode[] = ["HARI", "MINGGU", "BULAN"];

const DAYS = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU", "MINGGU"];
const DAYS_SHORT = ["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "MIN"];
const MONTHS = [
  "JANUARI",
  "FEBRUARI",
  "MARET",
  "APRIL",
  "MEI",
  "JUNI",
  "JULI",
  "AGUSTUS",
  "SEPTEMBER",
  "OKTOBER",
  "NOVEMBER",
  "DESEMBER",
];
const MONTHS_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MEI",
  "JUN",
  "JUL",
  "AGU",
  "SEP",
  "OKT",
  "NOV",
  "DES",
];

// 15000 -> "Rp.15.000"
const rp = (n: number) =>
  "Rp." + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
// 1250000 -> "1,3jt", 30000 -> "30k"
const shortRp = (n: number) =>
  n >= 1000000
    ? `${(n / 1000000).toFixed(1).replace(".0", "").replace(".", ",")}jt`
    : n >= 1000
      ? `${Math.round(n / 1000)}k`
      : String(n);

const two = (n: number) => String(n).padStart(2, "0");
const dateKey = (d: Date) =>
  `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dowOf = (d: Date) => (d.getDay() + 6) % 7; // Senin = 0 ... Minggu = 6
const weekOfMonth = (d: Date) => Math.min(4, Math.ceil(d.getDate() / 7)) - 1; // 0..3

// Satu baris transaksi di riwayat
function TrxRow({ t }: { t: Transaction }) {
  const d = new Date(t.time);
  return (
    <View style={styles.trx}>
      <View style={styles.trxTop}>
        <Text style={styles.trxId}>
          #{String(t.id).padStart(4, "0")} / {two(d.getHours())}:
          {two(d.getMinutes())}
        </Text>
        <Text style={styles.trxTotal}>{rp(t.total)}</Text>
      </View>
      <Text style={styles.trxItems}>
        {t.items.map((i) => `${i.name} x${i.qty}`).join(", ")}
      </Text>
      <View style={styles.trxTag}>
        <Text style={styles.trxTagText}>{t.method}</Text>
      </View>
    </View>
  );
}

export default function LaporanScreen() {
  const [fontsLoaded] = useFonts({
    SpaceMono_400Regular,
    SpaceMono_700Bold,
    SpaceGrotesk_700Bold,
  });
  const transactions = useTransactions();
  const products = useProducts();

  const [mode, setMode] = useState<Mode>("HARI");
  const [selDay, setSelDay] = useState(() => dowOf(new Date()));
  const [selWeek, setSelWeek] = useState(() => weekOfMonth(new Date()));
  const [selMonth, setSelMonth] = useState(() => new Date().getMonth());
  const [monthPage, setMonthPage] = useState(() =>
    Math.floor(new Date().getMonth() / 4),
  );
  const [openDays, setOpenDays] = useState<Record<string, boolean>>({});
  const [exportMonth, setExportMonth] = useState(() => new Date().getMonth());
  const [exporting, setExporting] = useState(false);

  if (!fontsLoaded) return null;

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const mondayDate = today.getDate() - dowOf(today);
  const mondayTs = new Date(year, month, mondayDate).getTime();

  const rows = transactions.map((t) => ({ t, d: new Date(t.time) }));

  // Transaksi masuk ke batang nomor berapa (-1 = di luar periode yang ditampilkan)
  const bucketIndex = (d: Date): number => {
    if (mode === "HARI") {
      const diff = Math.round((startOfDay(d).getTime() - mondayTs) / 86400000);
      return diff >= 0 && diff < 7 ? diff : -1;
    }
    if (mode === "MINGGU") {
      return d.getFullYear() === year && d.getMonth() === month
        ? weekOfMonth(d)
        : -1;
    }
    return d.getFullYear() === year ? d.getMonth() : -1;
  };

  const bucketCount = mode === "HARI" ? 7 : mode === "MINGGU" ? 4 : 12;
  const omzetPerBucket = Array.from({ length: bucketCount }, () => 0);
  for (const r of rows) {
    const i = bucketIndex(r.d);
    if (i >= 0) omzetPerBucket[i] += r.t.total;
  }

  const sel = mode === "HARI" ? selDay : mode === "MINGGU" ? selWeek : selMonth;
  const select = (i: number) => {
    if (mode === "HARI") setSelDay(i);
    else if (mode === "MINGGU") setSelWeek(i);
    else setSelMonth(i);
  };
  const goMonthPage = (p: number) => {
    setMonthPage(p);
    setSelMonth(p * 4); // langsung pilih bulan pertama di halaman baru
  };

  // Batang yang tampil di grafik
  const barIndexes =
    mode === "BULAN"
      ? [0, 1, 2, 3].map((k) => monthPage * 4 + k)
      : Array.from({ length: bucketCount }, (_, i) => i);
  const bars = barIndexes.map((i) => ({
    index: i,
    value: omzetPerBucket[i],
    label:
      mode === "HARI"
        ? DAYS_SHORT[i]
        : mode === "MINGGU"
          ? `MINGGU ${i + 1}`
          : MONTHS_SHORT[i],
  }));
  const maxValue = Math.max(1, ...bars.map((b) => b.value));

  // Periode yang sedang dipilih
  const selDate = new Date(year, month, mondayDate + selDay);
  const weekStart = selWeek * 7 + 1;
  const weekEnd = selWeek === 3 ? daysInMonth : weekStart + 6;
  const periodLabel =
    mode === "HARI"
      ? `${DAYS[selDay]}, ${selDate.getDate()} ${MONTHS_SHORT[selDate.getMonth()]}`
      : mode === "MINGGU"
        ? `MINGGU ${selWeek + 1} (${weekStart}-${weekEnd} ${MONTHS_SHORT[month]})`
        : `${MONTHS[selMonth]} ${year}`;
  const chartTitle =
    mode === "HARI"
      ? "PENJUALAN MINGGU INI"
      : mode === "MINGGU"
        ? `PENJUALAN PER MINGGU / ${MONTHS[month]}`
        : `PENJUALAN PER BULAN / ${year}`;

  // Transaksi di periode terpilih (urutan terbaru dulu)
  const inSel = rows.filter((r) => bucketIndex(r.d) === sel);
  const omzetSel = inSel.reduce((sum, r) => sum + r.t.total, 0);

  // Produk terlaris di periode terpilih
  const tally = new Map<string, { name: string; qty: number }>();
  for (const r of inSel) {
    for (const l of r.t.items) {
      const cur = tally.get(l.id);
      if (cur) cur.qty += l.qty;
      else tally.set(l.id, { name: l.name, qty: l.qty });
    }
  }
  const top = Array.from(tally.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);
  const topMax = top.length > 0 ? top[0].qty : 1;

  // Rekap per hari (untuk tab MINGGU dan BULAN)
  const groups: {
    key: string;
    label: string;
    rows: typeof inSel;
    total: number;
  }[] = [];
  if (mode !== "HARI") {
    for (const r of inSel) {
      const key = dateKey(r.d);
      let g = groups[groups.length - 1];
      if (!g || g.key !== key) {
        g = {
          key,
          label: `${DAYS_SHORT[dowOf(r.d)]}, ${r.d.getDate()} ${MONTHS_SHORT[r.d.getMonth()]}`,
          rows: [],
          total: 0,
        };
        groups.push(g);
      }
      g.rows.push(r);
      g.total += r.t.total;
    }
  }
  const toggleDay = (key: string) =>
    setOpenDays((prev) => ({ ...prev, [key]: !prev[key] }));

  // Data contoh
  const hasSample = transactions.some((t) => t.sample);
  const onSample = () => {
    if (hasSample) {
      clearSampleTransactions();
      return;
    }
    if (products.length === 0) {
      Alert.alert(
        "Belum ada produk",
        "Tambah menu dulu di halaman PRODUK, lalu isi data contoh.",
      );
      return;
    }
    addSampleTransactions(products);
  };

  // Ekspor Excel per bulan
  const exportRows = transactionsOfMonth(transactions, year, exportMonth);
  const exportOmzet = exportRows.reduce((sum, t) => sum + t.total, 0);
  const onExport = async () => {
    if (exporting) return;
    if (exportRows.length === 0) {
      Alert.alert(
        "Belum ada transaksi",
        `Tidak ada transaksi di ${MONTH_NAMES[exportMonth]} ${year}.`,
      );
      return;
    }
    setExporting(true);
    try {
      await exportMonthToExcel(transactions, year, exportMonth);
    } catch (e) {
      Alert.alert(
        "Ekspor gagal",
        e instanceof Error ? e.message : "Coba lagi.",
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={{ backgroundColor: C.ink }}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Laporan</Text>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Tab periode */}
        <View style={styles.row}>
          {MODES.map((m) => (
            <BrutalButton
              key={m}
              label={m}
              onPress={() => setMode(m)}
              bg={mode === m ? C.ink : C.surface}
              color={mode === m ? C.bg : C.ink}
              height={44}
              fontSize={13}
              style={{ flex: 1 }}
            />
          ))}
        </View>

        <Text style={styles.period}>{periodLabel}</Text>

        {/* Omzet dan jumlah transaksi */}
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <View
              style={[
                styles.shadow,
                { top: 4, left: 4, right: -4, bottom: -4 },
              ]}
            />
            <View style={[styles.stat, { backgroundColor: C.latte }]}>
              <Text style={styles.statLabel}>OMZET</Text>
              <Text
                style={styles.statValue}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {rp(omzetSel)}
              </Text>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <View
              style={[
                styles.shadow,
                { top: 4, left: 4, right: -4, bottom: -4 },
              ]}
            />
            <View style={[styles.stat, { backgroundColor: C.accent }]}>
              <Text style={styles.statLabel}>TRANSAKSI</Text>
              <Text style={styles.statValue}>{inSel.length}</Text>
            </View>
          </View>
        </View>

        {/* Grafik */}
        <View style={styles.box}>
          <Text style={styles.boxTitle}>{chartTitle}</Text>

          {mode === "BULAN" && (
            <View style={styles.pager}>
              <Pressable
                onPress={() => goMonthPage(monthPage - 1)}
                disabled={monthPage === 0}
                accessibilityRole="button"
                accessibilityLabel="Empat bulan sebelumnya"
                style={[styles.arrow, monthPage === 0 && { opacity: 0.35 }]}
              >
                <Text style={styles.arrowText}>{"<"}</Text>
              </Pressable>
              <Text style={styles.pagerText}>
                {MONTHS_SHORT[monthPage * 4]} -{" "}
                {MONTHS_SHORT[monthPage * 4 + 3]} {year}
              </Text>
              <Pressable
                onPress={() => goMonthPage(monthPage + 1)}
                disabled={monthPage === 2}
                accessibilityRole="button"
                accessibilityLabel="Empat bulan berikutnya"
                style={[styles.arrow, monthPage === 2 && { opacity: 0.35 }]}
              >
                <Text style={styles.arrowText}>{">"}</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.chart}>
            {bars.map((b) => {
              const selected = b.index === sel;
              const h =
                b.value > 0 ? Math.max(6, (b.value / maxValue) * 90) : 3;
              return (
                <Pressable
                  key={b.index}
                  onPress={() => select(b.index)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${b.label}, omzet ${rp(b.value)}`}
                  style={{ flex: 1 }}
                >
                  <View style={styles.barArea}>
                    <Text style={styles.barValue}>
                      {b.value > 0 ? shortRp(b.value) : ""}
                    </Text>
                    <View
                      style={{
                        width: "70%",
                        height: h,
                        backgroundColor: selected ? C.accent : C.ink,
                        borderWidth: selected ? 2 : 0,
                        borderColor: C.ink,
                      }}
                    />
                  </View>
                  <Text
                    style={[styles.barLabel, selected && { fontFamily: MONO }]}
                  >
                    {b.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Produk terlaris */}
        <View style={styles.box}>
          <Text style={styles.boxTitle}>PRODUK TERLARIS / {periodLabel}</Text>
          {top.length === 0 ? (
            <Text style={styles.empty}>
              Belum ada penjualan di periode ini.
            </Text>
          ) : (
            top.map((p, i) => (
              <View key={p.name} style={styles.topRow}>
                <View style={styles.rank}>
                  <Text style={styles.rankText}>{i + 1}</Text>
                </View>
                <Text style={styles.topName} numberOfLines={1}>
                  {p.name}
                </Text>
                <View
                  style={[
                    styles.topBar,
                    { width: Math.max(8, (p.qty / topMax) * 56) },
                  ]}
                />
                <Text style={styles.topQty}>{p.qty}X</Text>
              </View>
            ))
          )}
        </View>

        {/* Riwayat transaksi */}
        <View style={{ gap: 12 }}>
          <Text style={styles.boxTitle}>
            RIWAYAT TRANSAKSI / {inSel.length} TRX / {rp(omzetSel)}
          </Text>

          {inSel.length === 0 && (
            <Text style={styles.empty}>
              Belum ada transaksi di periode ini.
            </Text>
          )}

          {mode === "HARI" && inSel.map((r) => <TrxRow key={r.t.id} t={r.t} />)}

          {mode !== "HARI" &&
            groups.map((g) => {
              const open = !!openDays[g.key];
              return (
                <View key={g.key} style={{ gap: 10 }}>
                  <Pressable
                    onPress={() => toggleDay(g.key)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    accessibilityLabel={`Rekap ${g.label}`}
                    style={[
                      styles.groupHead,
                      open && { backgroundColor: C.latte },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.groupLabel}>{g.label}</Text>
                      <Text style={styles.groupSub}>
                        {g.rows.length} TRANSAKSI
                      </Text>
                    </View>
                    <Text style={styles.groupTotal}>{rp(g.total)}</Text>
                    <Text style={styles.groupMark}>{open ? "-" : "+"}</Text>
                  </Pressable>
                  {open && g.rows.map((r) => <TrxRow key={r.t.id} t={r.t} />)}
                </View>
              );
            })}
        </View>

        {/* Ekspor Excel per bulan */}
        <View style={styles.box}>
          <Text style={styles.boxTitle}>EKSPOR LAPORAN KE EXCEL</Text>
          <View style={styles.pager}>
            <Pressable
              onPress={() => setExportMonth((m) => Math.max(0, m - 1))}
              disabled={exportMonth === 0}
              accessibilityRole="button"
              accessibilityLabel="Bulan sebelumnya"
              style={[styles.arrow, exportMonth === 0 && { opacity: 0.35 }]}
            >
              <Text style={styles.arrowText}>{"<"}</Text>
            </Pressable>
            <Text style={styles.pagerText}>
              {MONTHS[exportMonth]} {year}
            </Text>
            <Pressable
              onPress={() => setExportMonth((m) => Math.min(11, m + 1))}
              disabled={exportMonth === 11}
              accessibilityRole="button"
              accessibilityLabel="Bulan berikutnya"
              style={[styles.arrow, exportMonth === 11 && { opacity: 0.35 }]}
            >
              <Text style={styles.arrowText}>{">"}</Text>
            </Pressable>
          </View>
          <Text style={styles.empty}>
            {exportRows.length} transaksi / {rp(exportOmzet)}
          </Text>
          <BrutalButton
            label={exporting ? "MEMBUAT FILE..." : "EKSPOR EXCEL"}
            onPress={onExport}
            bg={C.accent}
            height={52}
            fontSize={16}
            border={4}
            shadow={5}
          />
          <Text style={styles.empty}>
            File .xlsx berisi menu yang dipesan tiap hari dan total
            pemasukannya, plus total satu bulan.
          </Text>
        </View>

        {/* Data contoh */}
        <View style={styles.sampleBox}>
          <Text style={styles.boxTitle}>DATA CONTOH (UNTUK COBA)</Text>
          <Text style={styles.empty}>
            Mengisi transaksi acak dari Januari sampai kemarin memakai menu yang
            ada, supaya grafik Hari, Minggu, dan Bulan bisa dicoba.
          </Text>
          <BrutalButton
            label={hasSample ? "HAPUS DATA CONTOH" : "ISI DATA CONTOH"}
            onPress={onSample}
            bg={hasSample ? C.danger : C.surface}
            color={hasSample ? "#FFFFFF" : C.ink}
            height={48}
            fontSize={14}
          />
        </View>
      </ScrollView>

      <BottomNav active="LAPORAN" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  content: {
    paddingTop: 16,
    paddingBottom: 28,
    paddingHorizontal: 20,
    gap: 18,
  },
  row: { flexDirection: "row", gap: 14 },

  shadow: { position: "absolute", backgroundColor: C.ink },

  header: { height: 56, paddingHorizontal: 16, justifyContent: "center" },
  headerTitle: { fontFamily: HEADING, fontSize: 24, color: C.bg },

  period: { fontFamily: HEADING, fontSize: 20, color: C.ink },

  stat: { borderWidth: 3, borderColor: C.ink, padding: 10, gap: 2 },
  statLabel: { fontFamily: MONO, fontSize: 11, color: C.ink },
  statValue: { fontFamily: HEADING, fontSize: 22, color: C.ink },

  box: {
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    padding: 12,
    gap: 10,
  },
  boxTitle: { fontFamily: MONO, fontSize: 12, color: C.ink },

  pager: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  arrow: {
    width: 44,
    height: 44,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowText: { fontFamily: MONO, fontSize: 20, color: C.ink },
  pagerText: { fontFamily: MONO, fontSize: 14, color: C.ink },

  chart: { flexDirection: "row", gap: 6 },
  barArea: {
    height: 118,
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 3,
  },
  barValue: { fontFamily: MONO_REGULAR, fontSize: 9, color: C.ink },
  barLabel: {
    fontFamily: MONO_REGULAR,
    fontSize: 10,
    color: C.ink,
    textAlign: "center",
    marginTop: 4,
  },

  topRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 32 },
  rank: {
    width: 24,
    height: 24,
    backgroundColor: C.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: { fontFamily: MONO, fontSize: 12, color: C.bg },
  topName: { flex: 1, fontFamily: MONO, fontSize: 12, color: C.ink },
  topBar: { height: 10, backgroundColor: C.ink },
  topQty: {
    width: 40,
    textAlign: "right",
    fontFamily: MONO,
    fontSize: 12,
    color: C.ink,
  },

  empty: { fontFamily: MONO_REGULAR, fontSize: 12, color: C.ink },

  groupHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  groupLabel: { fontFamily: MONO, fontSize: 13, color: C.ink },
  groupSub: { fontFamily: MONO_REGULAR, fontSize: 10, color: C.ink },
  groupTotal: { fontFamily: MONO, fontSize: 13, color: C.ink },
  groupMark: {
    fontFamily: MONO,
    fontSize: 20,
    color: C.ink,
    width: 16,
    textAlign: "center",
  },

  trx: {
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    padding: 10,
    gap: 4,
  },
  trxTop: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  trxId: { fontFamily: MONO, fontSize: 12, color: C.ink },
  trxTotal: { fontFamily: MONO, fontSize: 12, color: C.ink },
  trxItems: { fontFamily: MONO_REGULAR, fontSize: 11, color: C.ink },
  trxTag: {
    alignSelf: "flex-start",
    backgroundColor: C.ink,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  trxTagText: { fontFamily: MONO, fontSize: 10, color: C.bg },

  sampleBox: {
    borderWidth: 3,
    borderColor: C.ink,
    borderStyle: "dashed",
    padding: 12,
    gap: 10,
  },
});
