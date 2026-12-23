// app/beranda.tsx — Halaman 2: Beranda (transaksi kasir)
// Menu diambil dari halaman Produk. Tap produk -> masuk keranjang (+1). Untuk pesanan banyak:
// tahan menu, atau tap angka jumlah (di kartu atau di keranjang), lalu ketik jumlahnya lewat numpad.

import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';
import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
    useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomNav } from '../components/bottom-nav';
import { BrutalButton, C, HEADING, MONO, MONO_REGULAR, rupiah } from '../components/brutal';
import { SettingsModal } from '../components/settings-modal';
import { BEST_SELLER_DAYS, useBestSellers } from '../store/bestseller';
import { addToCart, changeQty, setQty, useCart } from '../store/cart';
import { usePhotos } from '../store/photos';
import { useProducts, type Product } from '../store/products';

const FILTERS = ['Semua', 'Best Seller', 'Makanan', 'Minuman'] as const;
const QTY_KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['C', '0', 'DEL'],
];
type QtyTarget = { id: string; name: string; price: number };

export default function BerandaScreen() {
  const [fontsLoaded] = useFonts({
    SpaceMono_400Regular,
    SpaceMono_700Bold,
    SpaceGrotesk_700Bold,
  });
  const { width } = useWindowDimensions();
  const router = useRouter();
  const products = useProducts(); // daftar menu dari halaman Produk
  const cart = useCart(); // keranjang disimpan di store/cart.ts supaya halaman Bayar bisa membacanya
  const bestSellers = useBestSellers(products); // menu terlaris 7 hari terakhir
  const photos = usePhotos(); // foto menu dari galeri
  const [settingsOpen, setSettingsOpen] = useState(false); // pop-up PENGATURAN
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Semua');
  const [qtyTarget, setQtyTarget] = useState<QtyTarget | null>(null); // menu yang jumlahnya sedang diisi
  const [qtyInput, setQtyInput] = useState('');
  const [qtyFresh, setQtyFresh] = useState(true); // ketikan pertama menggantikan angka lama

  if (!fontsLoaded) return null;

  // id menu -> peringkat best seller (1 = paling laris)
  const rankOf = new Map(bestSellers.map((b, i) => [b.id, i + 1]));

  const GAP = 14;
  const cardW = (width - 40 - GAP * 2) / 3;

  const q = query.trim().toLowerCase();
  const visible = products.filter((p) => {
    const inFilter =
      filter === 'Semua' ||
      (filter === 'Best Seller' ? rankOf.has(p.id) : p.category === filter);
    return inFilter && p.name.toLowerCase().includes(q);
  });
  if (filter === 'Best Seller') {
    visible.sort((a, b) => (rankOf.get(a.id) ?? 0) - (rankOf.get(b.id) ?? 0));
  }

  const total = cart.reduce((sum, l) => sum + l.price * l.qty, 0);
  const count = cart.reduce((sum, l) => sum + l.qty, 0);

  const qtyInCart = (id: string) => cart.find((l) => l.id === id)?.qty ?? 0;

  // Tap produk: masuk keranjang (tap lagi, jumlahnya nambah)
  const onAdd = (p: Product) => addToCart(p);

  // Buka numpad jumlah untuk satu menu (dipakai saat pesanan banyak, misalnya 20 porsi)
  const openQty = (p: QtyTarget) => {
    const cur = qtyInCart(p.id);
    setQtyTarget({ id: p.id, name: p.name, price: p.price });
    setQtyInput(cur > 0 ? String(cur) : '');
    setQtyFresh(true);
  };

  const onQtyKey = (k: string) => {
    if (k === 'C') {
      setQtyInput('');
      setQtyFresh(false);
    } else if (k === 'DEL') {
      setQtyInput((v) => v.slice(0, -1));
      setQtyFresh(false);
    } else {
      setQtyInput((v) => {
        const base = qtyFresh || v === '0' ? '' : v;
        return base.length < 3 ? base + k : base;
      });
      setQtyFresh(false);
    }
  };

  const confirmQty = () => {
    // Kosong = tidak ada perubahan. Ketik 0 = hapus dari keranjang.
    if (qtyTarget && qtyInput !== '') setQty(qtyTarget, Number(qtyInput));
    setQtyTarget(null);
  };

  const onBayar = () => {
    if (cart.length === 0) {
      Alert.alert('Keranjang kosong', 'Pilih produk dulu.');
      return;
    }
    router.push('/bayar');
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      {/* Header */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: C.ink }}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Beranda</Text>
          <View style={styles.headerRight}>
            <Pressable
              onPress={() => setSettingsOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Pengaturan"
              style={styles.atur}
            >
              <Text style={styles.headerBadgeText}>ATUR</Text>
            </Pressable>
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>Keranjang: {count}</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <SettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onLock={() => {
          setSettingsOpen(false);
          router.replace('/');
        }}
      />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Search */}
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari produk..."
          placeholderTextColor="#6B5A4B"
          accessibilityLabel="Cari produk"
          style={styles.search}
        />

        {/* Filter kategori */}
        <View style={styles.chipRow}>
          {FILTERS.map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === f }}
              style={[styles.chip, { backgroundColor: filter === f ? C.accent : C.bg }]}
            >
              <Text style={styles.chipText}>{f}</Text>
            </Pressable>
          ))}
        </View>

        {products.length > 0 && (
          <Text style={styles.hint}>
            Tap menu = +1. Untuk pesanan banyak, tahan menu atau tap angka jumlah, lalu ketik jumlahnya.
          </Text>
        )}

        {/* Grid produk */}
        <View style={[styles.grid, { columnGap: GAP }]}>
          {visible.map((p) => {
            const inCart = qtyInCart(p.id);
            return (
              <Pressable
                key={p.id}
                onPress={() => onAdd(p)}
                onLongPress={() => openQty(p)}
                delayLongPress={350}
                accessibilityRole="button"
                accessibilityLabel={`Tambah ${p.name} ke keranjang`}
                style={{ width: cardW }}
              >
                {({ pressed }) => (
                  <View>
                    {!pressed && (
                      <View style={[styles.shadow, { top: 4, left: 4, right: -4, bottom: -4 }]} />
                    )}
                    <View
                      style={[
                        styles.card,
                        pressed && { transform: [{ translateX: 4 }, { translateY: 4 }] },
                      ]}
                    >
                      <View style={styles.thumb}>
                        {photos[p.id] ? (
                          <Image source={{ uri: photos[p.id] }} style={styles.thumbImg} />
                        ) : null}
                      </View>
                      <Text style={styles.cardName} numberOfLines={1} adjustsFontSizeToFit>
                        {p.name}
                      </Text>
                      <Text style={styles.cardCat}>{p.category}</Text>
                      <View style={styles.cardBottom}>
                        <Text style={styles.cardRank}>
                          {rankOf.has(p.id) ? `TOP ${rankOf.get(p.id)}` : ''}
                        </Text>
                        <Text style={styles.cardPrice}>{rupiah(p.price)}</Text>
                      </View>
                    </View>
                    {inCart > 0 && (
                      <Pressable
                        onPress={() => openQty(p)}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={`Ubah jumlah ${p.name}`}
                        style={styles.cardBadge}
                      >
                        <Text style={styles.cardBadgeText}>{inCart}</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {products.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>BELUM ADA PRODUK</Text>
            <Text style={styles.empty}>Tambahkan menu dulu di halaman PRODUK.</Text>
          </View>
        ) : (
          visible.length === 0 && (
            <Text style={styles.empty}>
              {filter === 'Best Seller' && !q
                ? `Belum ada penjualan ${BEST_SELLER_DAYS} hari terakhir.`
                : 'Produk tidak ditemukan.'}
            </Text>
          )
        )}

        {/* Keranjang */}
        <View>
          <View style={[styles.shadow, { top: 6, left: 6, right: -6, bottom: -6 }]} />
          <View style={styles.cart}>
            <View style={styles.cartHead}>
              <Text style={styles.cartTitle}>KERANJANG</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{count} ITEM</Text>
              </View>
            </View>

            {cart.length === 0 ? (
              <Text style={styles.empty}>Belum ada item. Tap produk untuk menambahkan.</Text>
            ) : (
              cart.map((line) => (
                <View key={line.id} style={styles.line}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lineName}>{line.name.toUpperCase()}</Text>
                    <Text style={styles.linePrice}>{rupiah(line.price, 'K')}</Text>
                  </View>
                  <View style={styles.qtyRow}>
                    <Pressable
                      onPress={() => changeQty(line.id, -1)}
                      accessibilityRole="button"
                      accessibilityLabel={`Kurangi ${line.name}`}
                      style={[styles.qtyBtn, { backgroundColor: C.bg }]}
                    >
                      <Text style={styles.qtyBtnText}>-</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => openQty(line)}
                      accessibilityRole="button"
                      accessibilityLabel={`Ubah jumlah ${line.name}`}
                      style={styles.qtyNum}
                    >
                      <Text style={styles.qtyText}>{line.qty}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => changeQty(line.id, 1)}
                      accessibilityRole="button"
                      accessibilityLabel={`Tambah ${line.name}`}
                      style={[styles.qtyBtn, { backgroundColor: C.accent }]}
                    >
                      <Text style={styles.qtyBtnText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>TOTAL</Text>
              <Text style={styles.totalValue}>{rupiah(total, 'K')}</Text>
            </View>

            <BrutalButton
              label="BAYAR >>"
              onPress={onBayar}
              bg={C.accent}
              height={52}
              fontSize={20}
              border={4}
              shadow={5}
            />
          </View>
        </View>
      </ScrollView>

      {/* Numpad jumlah */}
      <Modal visible={qtyTarget !== null} transparent animationType="fade" onRequestClose={() => setQtyTarget(null)}>
        <View style={styles.qtyOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setQtyTarget(null)} accessibilityLabel="Batal" />
          <View style={styles.qtyBoxWrap}>
            <View style={[styles.shadow, { top: 6, left: 6, right: -6, bottom: -6 }]} />
            <View style={styles.qtyBox}>
              <Text style={styles.qtyTitle}>JUMLAH</Text>
              <Text style={styles.qtyItem} numberOfLines={1}>
                {qtyTarget?.name.toUpperCase()}
              </Text>
              <View style={styles.qtyDisplay}>
                <Text style={styles.qtyDisplayText}>{qtyInput === '' ? '0' : qtyInput}</Text>
              </View>
              <Text style={styles.qtySub}>
                {qtyTarget ? `= ${rupiah(qtyTarget.price * Number(qtyInput || 0), 'K')}` : ''}
              </Text>
              {QTY_KEYS.map((row) => (
                <View key={row.join('')} style={styles.qtyKeyRow}>
                  {row.map((k) => {
                    const special = k === 'C' || k === 'DEL';
                    return (
                      <BrutalButton
                        key={k}
                        label={k}
                        onPress={() => onQtyKey(k)}
                        bg={special ? C.latte : C.surface}
                        height={52}
                        fontSize={k === 'C' ? 18 : k === 'DEL' ? 14 : 22}
                        shadow={3}
                        style={{ flex: 1 }}
                      />
                    );
                  })}
                </View>
              ))}
              <View style={styles.qtyKeyRow}>
                <BrutalButton label="BATAL" onPress={() => setQtyTarget(null)} height={52} fontSize={14} shadow={3} style={{ flex: 1 }} />
                <BrutalButton label="OK" onPress={confirmQty} bg={C.accent} height={52} fontSize={20} shadow={3} style={{ flex: 1 }} />
              </View>
              <Text style={styles.qtyNote}>Ketik 0 lalu OK untuk menghapus dari keranjang.</Text>
            </View>
          </View>
        </View>
      </Modal>

      <BottomNav active="BERANDA" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  content: { paddingTop: 16, paddingBottom: 24, paddingHorizontal: 20, gap: 18 },

  shadow: { position: 'absolute', backgroundColor: C.ink },

  header: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontFamily: HEADING, fontSize: 24, color: C.bg },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  atur: {
    backgroundColor: C.latte,
    borderWidth: 2,
    borderColor: C.bg,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  headerBadge: {
    backgroundColor: C.accent,
    borderWidth: 2,
    borderColor: C.bg,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  headerBadgeText: { fontFamily: MONO, fontSize: 12, color: C.ink },

  search: {
    height: 44,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.bg,
    paddingHorizontal: 12,
    fontFamily: MONO,
    fontSize: 14,
    color: C.ink,
  },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    height: 44,
    paddingHorizontal: 12,
    borderWidth: 3,
    borderColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontFamily: MONO, fontSize: 13, color: C.ink },

  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 18 },
  card: {
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.bg,
    padding: 8,
    gap: 4,
  },
  thumb: { height: 56, borderWidth: 2, borderColor: C.ink, overflow: 'hidden' },
  thumbImg: { width: '100%', height: '100%' },
  cardName: { fontFamily: MONO, fontSize: 12, color: C.ink },
  cardCat: { fontFamily: MONO_REGULAR, fontSize: 9, color: C.ink },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardRank: { fontFamily: MONO, fontSize: 9, color: C.ink },
  cardPrice: { fontFamily: MONO, fontSize: 11, color: C.ink },
  cardBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: C.ink,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBadgeText: { fontFamily: MONO, fontSize: 12, color: C.ink },

  empty: { fontFamily: MONO_REGULAR, fontSize: 12, color: C.ink },
  emptyBox: {
    borderWidth: 3,
    borderColor: C.ink,
    borderStyle: 'dashed',
    padding: 16,
    gap: 6,
    alignItems: 'center',
  },
  emptyTitle: { fontFamily: MONO, fontSize: 14, color: C.ink },

  cart: {
    borderWidth: 4,
    borderColor: C.ink,
    backgroundColor: C.bg,
    padding: 14,
    gap: 12,
  },
  cartHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cartTitle: { fontFamily: MONO, fontSize: 14, color: C.ink },
  countBadge: { backgroundColor: C.ink, paddingHorizontal: 8, paddingVertical: 2 },
  countText: { fontFamily: MONO, fontSize: 12, color: C.bg },

  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lineName: { fontFamily: MONO, fontSize: 13, color: C.ink },
  linePrice: { fontFamily: MONO_REGULAR, fontSize: 12, color: C.ink },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 40,
    height: 40,
    borderWidth: 3,
    borderColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { fontFamily: MONO, fontSize: 22, color: C.ink },
  qtyNum: {
    minWidth: 48,
    height: 40,
    paddingHorizontal: 6,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: { fontFamily: MONO, fontSize: 16, color: C.ink, textAlign: 'center' },

  hint: { fontFamily: MONO_REGULAR, fontSize: 10, color: C.ink },

  qtyOverlay: { flex: 1, backgroundColor: 'rgba(30,18,11,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  qtyBoxWrap: { width: '100%', maxWidth: 340 },
  qtyBox: { borderWidth: 4, borderColor: C.ink, backgroundColor: C.bg, padding: 14, gap: 10 },
  qtyTitle: { fontFamily: HEADING, fontSize: 22, color: C.ink },
  qtyItem: { fontFamily: MONO, fontSize: 13, color: C.ink },
  qtyDisplay: {
    height: 64,
    borderWidth: 4,
    borderColor: C.ink,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyDisplayText: { fontFamily: HEADING, fontSize: 38, color: C.ink },
  qtySub: { fontFamily: MONO, fontSize: 13, color: C.ink, textAlign: 'center' },
  qtyKeyRow: { flexDirection: 'row', gap: 10 },
  qtyNote: { fontFamily: MONO_REGULAR, fontSize: 10, color: C.ink, textAlign: 'center' },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 3,
    borderTopColor: C.ink,
  },
  totalLabel: { fontFamily: MONO, fontSize: 14, color: C.ink },
  totalValue: { fontFamily: HEADING, fontSize: 22, color: C.ink },
}); 