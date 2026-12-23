// app/bayar.tsx — Halaman 3: Bayar + Struk
// Alur: pilih metode -> (tunai: isi uang, hitung kembalian) -> CETAK / BAGIKAN
// -> transaksi disimpan, keranjang dikosongkan, kembali ke Beranda.

import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk";
import {
  SpaceMono_400Regular,
  SpaceMono_700Bold,
} from "@expo-google-fonts/space-mono";
import { useFonts } from "expo-font";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import {
  BrutalButton,
  C,
  HEADING,
  MONO,
  MONO_REGULAR,
} from "../components/brutal";
import { clearCart, getCart } from "../store/cart";
import { useSettings } from "../store/settings";
import {
  addTransaction,
  type CartLine,
  type PayMethod,
} from "../store/transactions";

// ====== ISI SESUAI TOKO ======
const STORE_NAME = "AYO NGOPI";
// Rekening dan gambar QRIS diisi lewat tombol ATUR di Beranda (store/settings.ts).
// =============================

const METHODS: PayMethod[] = ["TUNAI", "TRANSFER", "QRISH"];
const KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["C", "0", "DEL"],
];
const MAX_DIGITS = 9;

// 15000 -> "Rp.15.000"
const rp = (n: number) =>
  "Rp." + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const two = (n: number) => String(n).padStart(2, "0");
const formatDate = (d: Date) =>
  `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`;

// Pola QR contoh (TIDAK bisa di-scan). Dipakai kalau gambar QRIS belum diisi.
const N = 21;
function qrCell(r: number, c: number) {
  const inFinder = (r0: number, c0: number) =>
    r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7;
  const finder = (r0: number, c0: number) => {
    const rr = r - r0;
    const cc = c - c0;
    const edge = rr === 0 || rr === 6 || cc === 0 || cc === 6;
    const core = rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4;
    return edge || core;
  };
  if (inFinder(0, 0)) return finder(0, 0);
  if (inFinder(0, N - 7)) return finder(0, N - 7);
  if (inFinder(N - 7, 0)) return finder(N - 7, 0);
  if ((r < 8 && c < 8) || (r < 8 && c > N - 9) || (r > N - 9 && c < 8))
    return false;
  return (r * 7 + c * 13 + r * c) % 5 < 2;
}

function SampleQr({ cell = 8 }: { cell?: number }) {
  return (
    <View accessibilityLabel="Contoh kode QR">
      {Array.from({ length: N }, (_, r) => (
        <View key={r} style={{ flexDirection: "row" }}>
          {Array.from({ length: N }, (_, c) => (
            <View
              key={c}
              style={{
                width: cell,
                height: cell,
                backgroundColor: qrCell(r, c) ? C.ink : C.surface,
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export default function BayarScreen() {
  const settings = useSettings();
  const [fontsLoaded] = useFonts({
    SpaceMono_400Regular,
    SpaceMono_700Bold,
    SpaceGrotesk_700Bold,
  });
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Isi keranjang diambil sekali saat halaman dibuka
  const [items] = useState<CartLine[]>(() => getCart());
  const [now] = useState(() => new Date());
  const [method, setMethod] = useState<PayMethod>("TUNAI");
  const [paid, setPaid] = useState(0); // uang diterima (khusus tunai)
  const [padOpen, setPadOpen] = useState(false);
  const [padValue, setPadValue] = useState("");

  if (!fontsLoaded) return null;

  const total = items.reduce((sum, l) => sum + l.price * l.qty, 0);
  const isCash = method === "TUNAI";
  const paidAmount = isCash ? paid : total; // QRIS dan transfer dianggap lunas sesuai total
  const enough = paidAmount >= total;
  const change = enough ? paidAmount - total : 0;
  const short = isCash && paid > 0 && paid < total;

  // ---- Numpad isi uang ----
  const openPad = () => {
    setPadValue(paid > 0 ? String(paid) : "");
    setPadOpen(true);
  };

  const onPadKey = (k: string) => {
    if (k === "C") setPadValue("");
    else if (k === "DEL") setPadValue((v) => v.slice(0, -1));
    else
      setPadValue((v) => {
        if (v === "" && (k === "0" || k === "000")) return v; // hindari angka nol di depan
        const next = v + k;
        return next.length <= MAX_DIGITS ? next : v;
      });
  };

  const confirmPad = () => {
    setPaid(Number(padValue || "0"));
    setPadOpen(false);
  };

  // ---- Struk ----
  const receiptText = () =>
    [
      STORE_NAME,
      formatDate(now),
      "--------------------------",
      ...items.map((l) => `${l.name} x${l.qty}  ${rp(l.price * l.qty)}`),
      "--------------------------",
      `TOTAL   ${rp(total)}`,
      `${method}   ${rp(paidAmount)}`,
      `KEMBALI ${rp(change)}`,
      "",
      "Terima kasih!",
    ].join("\n");

  const finish = (action: "CETAK" | "BAGIKAN") => {
    if (!enough) {
      Alert.alert("Uang kurang", `Masih kurang ${rp(total - paidAmount)}.`);
      return;
    }
    const text = receiptText();
    addTransaction({ items, total, method, paid: paidAmount, change });
    clearCart();
    router.dismissTo("/beranda");
    // TODO: CETAK ke printer butuh library khusus (tidak jalan di Expo Go), jadi sementara hanya menyimpan
    if (action === "BAGIKAN") Share.share({ message: text }).catch(() => {});
    else
      Alert.alert(
        "Transaksi tersimpan",
        "Struk sudah dibuat. (Cetak ke printer menyusul.)",
      );
  };

  if (items.length === 0) {
    return (
      <View
        style={[
          styles.root,
          { padding: 20, gap: 16, justifyContent: "center" },
        ]}
      >
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={styles.label}>KERANJANG KOSONG</Text>
        <BrutalButton
          label="< KEMBALI"
          onPress={() => router.back()}
          bg={C.accent}
          height={52}
          fontSize={18}
          border={4}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={{ backgroundColor: C.ink }}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke Beranda"
            style={styles.backBtn}
          >
            <Text style={styles.backText}>{"< KASIR"}</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 32 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Total tagihan */}
        <View>
          <View
            style={[styles.shadow, { top: 6, left: 6, right: -6, bottom: -6 }]}
          />
          <View style={styles.totalBox}>
            <Text style={styles.totalLabel}>TOTAL TAGIHAN</Text>
            <Text
              style={styles.totalValue}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {rp(total)}
            </Text>
          </View>
        </View>

        {/* Metode bayar */}
        <View style={styles.row}>
          {METHODS.map((m) => (
            <BrutalButton
              key={m}
              label={m}
              onPress={() => setMethod(m)}
              bg={method === m ? C.ink : C.surface}
              color={method === m ? C.bg : C.ink}
              height={44}
              fontSize={13}
              style={{ flex: 1 }}
            />
          ))}
        </View>

        {/* TUNAI */}
        {isCash && (
          <>
            <View style={{ gap: 10 }}>
              <Text style={styles.label}>UANG DI TERIMA</Text>
              <Pressable
                onPress={openPad}
                accessibilityRole="button"
                accessibilityLabel="Isi uang diterima"
                style={styles.moneyBox}
              >
                <Text style={styles.moneyText}>{rp(paid)}</Text>
              </Pressable>
              <View style={styles.row}>
                <BrutalButton
                  label="UANG PAS"
                  onPress={() => setPaid(total)}
                  height={44}
                  fontSize={13}
                  style={{ flex: 1 }}
                />
                <BrutalButton
                  label="ISI UANG"
                  onPress={openPad}
                  height={44}
                  fontSize={13}
                  style={{ flex: 1 }}
                />
                <BrutalButton
                  label="100K"
                  onPress={() => setPaid(100000)}
                  height={44}
                  fontSize={13}
                  style={{ flex: 1 }}
                />
              </View>
            </View>

            <View
              style={[styles.changeBox, short && { backgroundColor: C.danger }]}
            >
              <Text style={[styles.changeLabel, short && { color: "#FFFFFF" }]}>
                {short ? "KURANG" : "KEMBALIAN"}
              </Text>
              <Text style={[styles.changeValue, short && { color: "#FFFFFF" }]}>
                {rp(short ? total - paid : change)}
              </Text>
            </View>
          </>
        )}

        {/* QRISH */}
        {method === "QRISH" && (
          <View style={styles.payBox}>
            <Text style={styles.label}>SCAN UNTUK BAYAR</Text>
            <View style={styles.qrFrame}>
              {settings.qris ? (
                <Image
                  source={{ uri: settings.qris }}
                  style={{ width: 200, height: 200 }}
                  resizeMode="contain"
                />
              ) : (
                <SampleQr />
              )}
            </View>
            {!settings.qris && (
              <Text style={styles.bankHolder}>
                QRIS belum diisi. Atur lewat tombol ATUR di Beranda.
              </Text>
            )}
            <Text style={styles.payAmount}>{rp(total)}</Text>
          </View>
        )}

        {/* TRANSFER */}
        {method === "TRANSFER" && (
          <View style={styles.payBox}>
            <Text style={styles.label}>TRANSFER KE REKENING</Text>
            <Text style={styles.bankName}>
              {settings.bankName || "BELUM DIATUR"}
            </Text>
            <Text style={styles.bankNumber} selectable>
              {settings.accountNumber || "-"}
            </Text>
            <Text style={styles.bankHolder}>
              {settings.accountName
                ? `a.n. ${settings.accountName}`
                : "Isi rekening lewat tombol ATUR di Beranda."}
            </Text>
            <View style={styles.payDivider} />
            <Text style={styles.label}>JUMLAH TRANSFER</Text>
            <Text style={styles.payAmount}>{rp(total)}</Text>
          </View>
        )}

        {/* Struk */}
        <View style={styles.strukBar}>
          <Text style={styles.strukBarText}>STRUK {STORE_NAME}</Text>
        </View>

        <View style={styles.strukBox}>
          <Text style={styles.strukStore}>{STORE_NAME}</Text>
          <Text style={styles.strukDate}>{formatDate(now)}</Text>
          <Text style={styles.dash} numberOfLines={1} ellipsizeMode="clip">
            {"- ".repeat(40)}
          </Text>
          {items.map((l) => (
            <View key={l.id} style={styles.strukRow}>
              <Text style={[styles.strukText, { flex: 1 }]} numberOfLines={1}>
                {l.name} x{l.qty}
              </Text>
              <Text style={styles.strukText}>{rp(l.price * l.qty)}</Text>
            </View>
          ))}
          <Text style={styles.dash} numberOfLines={1} ellipsizeMode="clip">
            {"- ".repeat(40)}
          </Text>
          <View style={styles.strukRow}>
            <Text style={styles.strukBold}>TOTAL</Text>
            <Text style={styles.strukBold}>{rp(total)}</Text>
          </View>
          <View style={styles.strukRow}>
            <Text style={styles.strukText}>{method}</Text>
            <Text style={styles.strukText}>{rp(paidAmount)}</Text>
          </View>
          <View style={styles.strukRow}>
            <Text style={styles.strukText}>KEMBALI</Text>
            <Text style={styles.strukText}>{rp(change)}</Text>
          </View>

          <View style={[styles.row, { marginTop: 8 }]}>
            <BrutalButton
              label="CETAK"
              onPress={() => finish("CETAK")}
              height={48}
              fontSize={15}
              border={3}
              style={{ flex: 1 }}
            />
            <BrutalButton
              label="BAGIKAN"
              onPress={() => finish("BAGIKAN")}
              bg={C.accent}
              height={48}
              fontSize={15}
              border={3}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </ScrollView>

      {/* Numpad isi uang */}
      <Modal
        visible={padOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPadOpen(false)}
      >
        <View style={styles.overlay}>
          <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>ISI UANG</Text>
              <Pressable
                onPress={() => setPadOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Batal"
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>BATAL</Text>
              </Pressable>
            </View>

            <View style={styles.padDisplay}>
              <Text
                style={styles.padDisplayText}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {rp(Number(padValue || "0"))}
              </Text>
            </View>

            <View style={{ gap: 16 }}>
              {KEYS.map((row) => (
                <View key={row.join("")} style={styles.row}>
                  {row.map((k) => (
                    <BrutalButton
                      key={k}
                      label={k}
                      onPress={() => onPadKey(k)}
                      bg={k === "C" || k === "DEL" ? C.latte : C.surface}
                      height={56}
                      fontSize={k === "C" ? 20 : k === "DEL" ? 16 : 24}
                      style={{ flex: 1 }}
                    />
                  ))}
                </View>
              ))}
              <View style={styles.row}>
                <BrutalButton
                  label="000"
                  onPress={() => onPadKey("000")}
                  height={56}
                  fontSize={20}
                  style={{ flex: 1 }}
                />
                <BrutalButton
                  label="OK"
                  onPress={confirmPad}
                  bg={C.accent}
                  height={56}
                  fontSize={22}
                  border={4}
                  style={{ flex: 2 }}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  content: { paddingTop: 20, paddingHorizontal: 20, gap: 18 },
  row: { flexDirection: "row", gap: 12 },

  shadow: { position: "absolute", backgroundColor: C.ink },

  header: { height: 56, paddingHorizontal: 16, justifyContent: "center" },
  backBtn: { height: 44, justifyContent: "center", alignSelf: "flex-start" },
  backText: { fontFamily: HEADING, fontSize: 24, color: C.bg },

  totalBox: {
    borderWidth: 4,
    borderColor: C.ink,
    backgroundColor: C.accent,
    padding: 14,
    gap: 4,
  },
  totalLabel: { fontFamily: MONO, fontSize: 13, color: C.ink },
  totalValue: { fontFamily: HEADING, fontSize: 36, color: C.ink },

  label: { fontFamily: MONO, fontSize: 14, color: C.ink },
  moneyBox: {
    height: 52,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    paddingHorizontal: 14,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  moneyText: { fontFamily: MONO, fontSize: 22, color: C.ink },

  changeBox: {
    height: 52,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  changeLabel: { fontFamily: MONO, fontSize: 13, color: C.ink },
  changeValue: { fontFamily: MONO, fontSize: 22, color: C.ink },

  payBox: {
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    padding: 16,
    gap: 10,
    alignItems: "center",
  },
  qrFrame: {
    borderWidth: 3,
    borderColor: C.ink,
    padding: 8,
    backgroundColor: C.surface,
  },
  payAmount: { fontFamily: HEADING, fontSize: 26, color: C.ink },
  bankName: { fontFamily: MONO, fontSize: 16, color: C.ink },
  bankNumber: {
    fontFamily: HEADING,
    fontSize: 30,
    color: C.ink,
    letterSpacing: 1,
  },
  bankHolder: { fontFamily: MONO_REGULAR, fontSize: 13, color: C.ink },
  payDivider: {
    alignSelf: "stretch",
    height: 3,
    backgroundColor: C.ink,
    marginVertical: 4,
  },

  strukBar: {
    height: 40,
    backgroundColor: C.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  strukBarText: { fontFamily: MONO, fontSize: 13, color: C.accent },
  strukBox: {
    borderWidth: 3,
    borderColor: C.ink,
    borderStyle: "dashed",
    backgroundColor: C.surface,
    padding: 14,
    gap: 6,
  },
  strukStore: {
    fontFamily: MONO,
    fontSize: 14,
    color: C.ink,
    textAlign: "center",
  },
  strukDate: {
    fontFamily: MONO_REGULAR,
    fontSize: 11,
    color: C.ink,
    textAlign: "center",
  },
  dash: { fontFamily: MONO_REGULAR, fontSize: 12, color: C.ink },
  strukRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  strukText: { fontFamily: MONO_REGULAR, fontSize: 12, color: C.ink },
  strukBold: { fontFamily: MONO, fontSize: 13, color: C.ink },

  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(30,18,11,0.6)",
  },
  sheet: {
    backgroundColor: C.bg,
    borderTopWidth: 4,
    borderColor: C.ink,
    paddingTop: 16,
    paddingHorizontal: 20,
    gap: 16,
  },
  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetTitle: { fontFamily: HEADING, fontSize: 22, color: C.ink },
  cancelBtn: { height: 44, paddingHorizontal: 8, justifyContent: "center" },
  cancelText: {
    fontFamily: MONO,
    fontSize: 14,
    color: C.ink,
    textDecorationLine: "underline",
  },
  padDisplay: {
    height: 60,
    borderWidth: 4,
    borderColor: C.ink,
    backgroundColor: C.surface,
    paddingHorizontal: 14,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  padDisplayText: { fontFamily: MONO, fontSize: 28, color: C.ink },
});
