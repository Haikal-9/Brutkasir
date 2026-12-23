// app/produk.tsx — Halaman 4: Produk
// Tambah menu (nama, jenis, harga) dan hapus menu. Tanpa stok.
// Kartu BEST SELLER menunjukkan menu terlaris; tap untuk menyaring daftar jadi best seller saja.

import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk";
import {
  SpaceMono_400Regular,
  SpaceMono_700Bold,
} from "@expo-google-fonts/space-mono";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState, type ReactNode } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { BottomNav } from "../components/bottom-nav";
import {
  BrutalButton,
  C,
  HEADING,
  MONO,
  MONO_REGULAR,
} from "../components/brutal";
import { BEST_SELLER_DAYS, useBestSellers } from "../store/bestseller";
import { removeFromCart } from "../store/cart";
import { pickPhoto, removePhoto, setPhoto, usePhotos } from "../store/photos";
import {
  addProduct,
  deleteProduct,
  useProducts,
  type Category,
} from "../store/products";

const CATEGORIES: Category[] = ["Makanan", "Minuman"];

// 15000 -> "Rp.15.000"
const rp = (n: number) =>
  "Rp." + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const onlyDigits = (t: string) => t.replace(/[^0-9]/g, "");

// Panel yang naik dari bawah (dipakai untuk form tambah dan edit)
function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup"
              style={styles.closeBtn}
            >
              <Text style={styles.closeText}>TUTUP</Text>
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 14, paddingBottom: 6 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  numeric,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  numeric?: boolean;
  maxLength?: number;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#6B5A4B"
        keyboardType={numeric ? "number-pad" : "default"}
        maxLength={maxLength}
        accessibilityLabel={label}
        style={styles.input}
      />
    </View>
  );
}

// Kotak foto menu + tombol pilih dari galeri / hapus
function PhotoField({
  uri,
  busy,
  onPick,
  onClear,
}: {
  uri?: string | null;
  busy: boolean;
  onPick: () => void;
  onClear: () => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>FOTO (OPSIONAL)</Text>
      <View style={styles.photoRow}>
        <View style={styles.photoBox}>
          {uri ? (
            <Image source={{ uri }} style={styles.photoImg} />
          ) : (
            <Text style={styles.photoHint}>BELUM ADA FOTO</Text>
          )}
        </View>
        <View style={{ flex: 1, gap: 10 }}>
          <BrutalButton
            label={
              busy ? "MEMPROSES..." : uri ? "GANTI FOTO" : "PILIH DARI GALERI"
            }
            onPress={busy ? () => {} : onPick}
            bg={C.accent}
            height={46}
            fontSize={12}
            shadow={3}
          />
          {uri ? (
            <BrutalButton
              label="HAPUS FOTO"
              onPress={onClear}
              bg={C.surface}
              height={40}
              fontSize={12}
              shadow={3}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

export default function ProdukScreen() {
  const [fontsLoaded] = useFonts({
    SpaceMono_400Regular,
    SpaceMono_700Bold,
    SpaceGrotesk_700Bold,
  });
  const products = useProducts();
  const bestSellers = useBestSellers(products);
  const photos = usePhotos();

  const [query, setQuery] = useState("");
  const [onlyBest, setOnlyBest] = useState(false);
  const [picking, setPicking] = useState(false);

  // Form tambah produk
  const [addOpen, setAddOpen] = useState(false);
  const [fName, setFName] = useState("");
  const [fCat, setFCat] = useState<Category>("Makanan");
  const [fPrice, setFPrice] = useState("");
  const [fPhoto, setFPhoto] = useState<string | null>(null);

  // Edit produk (hapus)
  const [editId, setEditId] = useState<string | null>(null);

  if (!fontsLoaded) return null;

  const rankOf = new Map(bestSellers.map((b, i) => [b.id, i + 1]));
  const top = bestSellers[0];
  const editing = editId ? products.find((p) => p.id === editId) : undefined;

  const q = query.trim().toLowerCase();
  const visible = products
    .filter((p) => (onlyBest ? rankOf.has(p.id) : true))
    .filter((p) => p.name.toLowerCase().includes(q));
  if (onlyBest)
    visible.sort((a, b) => (rankOf.get(a.id) ?? 0) - (rankOf.get(b.id) ?? 0));

  const openAdd = () => {
    setFName("");
    setFCat("Makanan");
    setFPrice("");
    setFPhoto(null);
    setAddOpen(true);
  };

  // Buka galeri, lalu serahkan hasilnya ke apply()
  const choosePhoto = async (apply: (uri: string) => void) => {
    setPicking(true);
    try {
      const uri = await pickPhoto();
      if (uri) apply(uri);
    } catch {
      Alert.alert("Foto gagal dipilih", "Coba lagi, atau pilih foto lain.");
    } finally {
      setPicking(false);
    }
  };

  const saveNew = () => {
    const name = fName.trim();
    if (!name) {
      Alert.alert("Nama kosong", "Isi nama produk dulu.");
      return;
    }
    if (products.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      Alert.alert("Sudah ada", `Menu "${name}" sudah ada di daftar.`);
      return;
    }
    if (!fPrice || Number(fPrice) <= 0) {
      Alert.alert("Harga kosong", "Isi harga produk, harus lebih dari 0.");
      return;
    }
    const id = addProduct({ name, category: fCat, price: Number(fPrice) });
    if (fPhoto) setPhoto(id, fPhoto);
    setAddOpen(false);
  };

  const openEdit = (id: string) => setEditId(id);

  const confirmDelete = () => {
    if (!editing) return;
    const { id, name } = editing;
    Alert.alert("Hapus menu?", `${name} akan dihapus dari daftar.`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => {
          deleteProduct(id);
          removeFromCart(id);
          removePhoto(id);
          setEditId(null);
        },
      },
    ]);
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={{ backgroundColor: C.ink }}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Produk</Text>
          <Pressable
            onPress={openAdd}
            accessibilityRole="button"
            accessibilityLabel="Tambah produk"
            style={styles.addBtn}
          >
            <Text style={styles.addBtnText}>+ TAMBAH</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Statistik */}
        <View style={styles.statRow}>
          <View style={{ flex: 1 }}>
            <View
              style={[
                styles.shadow,
                { top: 4, left: 4, right: -4, bottom: -4 },
              ]}
            />
            <View style={[styles.stat, { backgroundColor: C.latte }]}>
              <Text style={styles.statLabel}>TOTAL PRODUK</Text>
              <Text style={styles.statValue}>{products.length}</Text>
              <Text style={styles.statHint}>SEMUA MENU</Text>
            </View>
          </View>
          <Pressable
            onPress={() => setOnlyBest((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ selected: onlyBest }}
            accessibilityLabel="Tampilkan menu best seller"
            style={{ flex: 1 }}
          >
            <View
              style={[
                styles.shadow,
                { top: 4, left: 4, right: -4, bottom: -4 },
              ]}
            />
            <View
              style={[
                styles.stat,
                { backgroundColor: onlyBest ? C.ink : C.accent },
              ]}
            >
              <Text style={[styles.statLabel, onlyBest && { color: C.bg }]}>
                BEST SELLER
              </Text>
              <Text
                style={[styles.statName, onlyBest && { color: C.bg }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {top ? top.name : "-"}
              </Text>
              <Text style={[styles.statHint, onlyBest && { color: C.bg }]}>
                {onlyBest
                  ? "TAP: TAMPILKAN SEMUA"
                  : top
                    ? `${top.qty} TERJUAL / ${BEST_SELLER_DAYS} HARI`
                    : "BELUM ADA PENJUALAN"}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Search */}
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari produk..."
          placeholderTextColor="#6B5A4B"
          accessibilityLabel="Cari produk"
          style={styles.search}
        />

        {/* Daftar produk */}
        <View style={{ gap: 16 }}>
          {visible.map((p) => (
            <View key={p.id}>
              <View
                style={[
                  styles.shadow,
                  { top: 4, left: 4, right: -4, bottom: -4 },
                ]}
              />
              <View style={styles.item}>
                <View style={styles.thumb}>
                  {photos[p.id] ? (
                    <Image
                      source={{ uri: photos[p.id] }}
                      style={styles.photoImg}
                    />
                  ) : null}
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text style={styles.itemSub}>
                    {p.category} / {rp(p.price)}
                  </Text>
                  {rankOf.has(p.id) && (
                    <View style={[styles.tag, { backgroundColor: C.accent }]}>
                      <Text style={styles.tagText}>
                        BEST SELLER #{rankOf.get(p.id)}
                      </Text>
                    </View>
                  )}
                </View>
                <BrutalButton
                  label="EDIT"
                  onPress={() => openEdit(p.id)}
                  height={44}
                  fontSize={12}
                  shadow={3}
                  style={{ width: 64 }}
                />
              </View>
            </View>
          ))}
        </View>

        {products.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>BELUM ADA PRODUK</Text>
            <Text style={styles.empty}>
              Tap + TAMBAH untuk menambah menu pertama.
            </Text>
          </View>
        ) : (
          visible.length === 0 && (
            <Text style={styles.empty}>
              {onlyBest && !q
                ? `Belum ada penjualan ${BEST_SELLER_DAYS} hari terakhir.`
                : "Produk tidak ditemukan."}
            </Text>
          )
        )}
      </ScrollView>

      <BottomNav active="PRODUK" />

      {/* Form tambah produk */}
      <Sheet
        visible={addOpen}
        title="TAMBAH PRODUK"
        onClose={() => setAddOpen(false)}
      >
        <Field
          label="NAMA PRODUK"
          value={fName}
          onChangeText={setFName}
          placeholder="Contoh: Americano"
          maxLength={30}
        />

        <View style={{ gap: 6 }}>
          <Text style={styles.label}>JENIS</Text>
          <View style={styles.row}>
            {CATEGORIES.map((c) => (
              <BrutalButton
                key={c}
                label={c}
                onPress={() => setFCat(c)}
                bg={fCat === c ? C.ink : C.surface}
                color={fCat === c ? C.bg : C.ink}
                height={48}
                fontSize={14}
                style={{ flex: 1 }}
              />
            ))}
          </View>
        </View>

        <Field
          label="HARGA (RP)"
          value={fPrice}
          onChangeText={(t) => setFPrice(onlyDigits(t))}
          placeholder="15000"
          numeric
          maxLength={9}
        />
        {fPrice !== "" && (
          <Text style={styles.preview}>{rp(Number(fPrice))}</Text>
        )}

        <PhotoField
          uri={fPhoto}
          busy={picking}
          onPick={() => choosePhoto(setFPhoto)}
          onClear={() => setFPhoto(null)}
        />

        <BrutalButton
          label="SIMPAN"
          onPress={saveNew}
          bg={C.accent}
          height={52}
          fontSize={18}
          border={4}
          shadow={5}
        />
      </Sheet>

      {/* Edit produk */}
      <Sheet
        visible={!!editing}
        title="EDIT MENU"
        onClose={() => setEditId(null)}
      >
        {editing && (
          <>
            <View style={styles.editInfo}>
              <Text style={styles.editName}>{editing.name}</Text>
              <Text style={styles.itemSub}>
                {editing.category} / {rp(editing.price)}
              </Text>
            </View>

            <PhotoField
              uri={photos[editing.id]}
              busy={picking}
              onPick={() => choosePhoto((uri) => setPhoto(editing.id, uri))}
              onClear={() => removePhoto(editing.id)}
            />

            <BrutalButton
              label="HAPUS MENU"
              onPress={confirmDelete}
              bg={C.danger}
              color="#FFFFFF"
              height={52}
              fontSize={16}
              border={4}
              shadow={5}
            />
          </>
        )}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  content: {
    paddingTop: 16,
    paddingBottom: 24,
    paddingHorizontal: 20,
    gap: 18,
  },
  row: { flexDirection: "row", gap: 12 },

  shadow: { position: "absolute", backgroundColor: C.ink },

  header: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: { fontFamily: HEADING, fontSize: 24, color: C.bg },
  addBtn: {
    height: 40,
    paddingHorizontal: 12,
    backgroundColor: C.accent,
    borderWidth: 3,
    borderColor: C.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { fontFamily: MONO, fontSize: 13, color: C.ink },

  statRow: { flexDirection: "row", gap: 14 },
  stat: { borderWidth: 3, borderColor: C.ink, padding: 10, gap: 2 },
  statLabel: { fontFamily: MONO, fontSize: 11, color: C.ink },
  statValue: { fontFamily: HEADING, fontSize: 28, color: C.ink },
  statName: { fontFamily: HEADING, fontSize: 22, color: C.ink, height: 34 },
  statHint: { fontFamily: MONO_REGULAR, fontSize: 9, color: C.ink },

  search: {
    height: 44,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    paddingHorizontal: 12,
    fontFamily: MONO,
    fontSize: 14,
    color: C.ink,
  },

  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    padding: 10,
  },
  thumb: {
    width: 56,
    height: 56,
    borderWidth: 2,
    borderColor: C.ink,
    overflow: "hidden",
  },
  photoImg: { width: "100%", height: "100%" },
  photoRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  photoBox: {
    width: 96,
    height: 96,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photoHint: {
    fontFamily: MONO_REGULAR,
    fontSize: 10,
    color: C.ink,
    textAlign: "center",
  },
  itemName: { fontFamily: MONO, fontSize: 13, color: C.ink },
  itemSub: { fontFamily: MONO_REGULAR, fontSize: 11, color: C.ink },
  tag: {
    alignSelf: "flex-start",
    borderWidth: 2,
    borderColor: C.ink,
    paddingHorizontal: 6,
  },
  tagText: { fontFamily: MONO, fontSize: 11, color: C.ink },

  empty: { fontFamily: MONO_REGULAR, fontSize: 12, color: C.ink },
  emptyBox: {
    borderWidth: 3,
    borderColor: C.ink,
    borderStyle: "dashed",
    padding: 16,
    gap: 6,
    alignItems: "center",
  },
  emptyTitle: { fontFamily: MONO, fontSize: 14, color: C.ink },

  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(30,18,11,0.6)",
  },
  sheet: {
    maxHeight: "90%",
    backgroundColor: C.bg,
    borderTopWidth: 4,
    borderColor: C.ink,
    paddingTop: 16,
    paddingHorizontal: 20,
    gap: 14,
  },
  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetTitle: { fontFamily: HEADING, fontSize: 22, color: C.ink },
  closeBtn: { height: 44, paddingHorizontal: 8, justifyContent: "center" },
  closeText: {
    fontFamily: MONO,
    fontSize: 14,
    color: C.ink,
    textDecorationLine: "underline",
  },

  label: { fontFamily: MONO, fontSize: 13, color: C.ink },
  input: {
    height: 48,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    paddingHorizontal: 12,
    fontFamily: MONO,
    fontSize: 16,
    color: C.ink,
  },
  preview: {
    fontFamily: MONO_REGULAR,
    fontSize: 12,
    color: C.ink,
    marginTop: -6,
  },

  editInfo: {
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    padding: 12,
    gap: 4,
  },
  editName: { fontFamily: HEADING, fontSize: 24, color: C.ink },
});
