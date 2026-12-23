// app/index.tsx — Halaman 1: Login (PIN) — revisi 2
// Tema: brutalism + kopi (Espresso + Karamel)
//
// Pertama kali aplikasi dibuka (belum ada PIN), layar ini jadi langkah pengaturan awal:
//   BUAT PIN -> ULANGI PIN -> DATA REKENING (boleh dilewati) -> QRIS (boleh dilewati) -> masuk.
// Setelah itu layar ini cuma login dengan PIN. Data rekening dan QRIS bisa diubah lagi lewat
// tombol ATUR di Beranda. PIN disimpan terenkripsi di HP, bukan di dalam kode.
//
// Install dulu (sekali saja) di folder project:
//   npx expo install expo-font @expo-google-fonts/space-mono @expo-google-fonts/space-grotesk expo-secure-store

import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';

import { BrutalButton, C, HEADING, MONO, MONO_REGULAR } from '../components/brutal';
import { BankSection, QrisSection } from '../components/store-setup';
import {
  MAX_FAILS,
  PIN_LENGTH,
  clearFails,
  getLockState,
  hasPin,
  registerFail,
  setPin as savePin,
  verifyPin,
} from '../store/pin';

type Mode = 'loading' | 'create' | 'confirm' | 'bank' | 'qris' | 'login';

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['C', '0', 'DEL'],
];

export default function LoginScreen() {
  const [fontsLoaded] = useFonts({
    SpaceMono_400Regular,
    SpaceMono_700Bold,
    SpaceGrotesk_700Bold,
  });
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('loading');
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [lockUntil, setLockUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);

  // Cek sudah punya PIN atau belum, dan apakah sedang dikunci
  useEffect(() => {
    let alive = true;
    (async () => {
      const [has, lock] = await Promise.all([hasPin(), getLockState()]);
      if (!alive) return;
      setLockUntil(lock.until);
      setMode(has ? 'login' : 'create');
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Hitung mundur saat dikunci
  useEffect(() => {
    if (lockUntil <= Date.now()) return;
    setNow(Date.now());
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= lockUntil) clearInterval(id);
    }, 500);
    return () => clearInterval(id);
  }, [lockUntil]);

  if (!fontsLoaded || mode === 'loading') return null;

  const locked = mode === 'login' && lockUntil > now;
  const secondsLeft = Math.max(0, Math.ceil((lockUntil - now) / 1000));
  const pinDisplay = Array.from({ length: PIN_LENGTH }, (_, i) => (i < pin.length ? '●' : '_')).join(' ');
  const usesNumpad = mode === 'create' || mode === 'confirm' || mode === 'login';

  const label =
    mode === 'create' ? 'BUAT PIN BARU (4 ANGKA)' : mode === 'confirm' ? 'ULANGI PIN' : 'MASUKKAN PIN';
  const buttonLabel = mode === 'create' ? 'LANJUT >>' : mode === 'confirm' ? 'SIMPAN PIN >>' : 'MASUK >>';

  const onKey = (k: string) => {
    if (locked || busy) return;
    setMessage(null);
    if (k === 'C') setPin('');
    else if (k === 'DEL') setPin((p) => p.slice(0, -1));
    else setPin((p) => (p.length < PIN_LENGTH ? p + k : p));
  };

  const onMasuk = async () => {
    if (locked || busy) return;
    if (pin.length < PIN_LENGTH) {
      Alert.alert('PIN belum lengkap', `Masukkan ${PIN_LENGTH} digit PIN.`);
      return;
    }

    // Langkah 1 membuat PIN: simpan sementara, minta diulang
    if (mode === 'create') {
      setFirstPin(pin);
      setPin('');
      setMode('confirm');
      return;
    }

    // Langkah 2 membuat PIN: harus sama dengan yang pertama
    if (mode === 'confirm') {
      if (pin !== firstPin) {
        setMessage('PIN TIDAK SAMA, ULANGI DARI AWAL');
        setPin('');
        setFirstPin('');
        setMode('create');
        return;
      }
      setBusy(true);
      try {
        await savePin(pin);
        clearFails();
        setPin('');
        setFirstPin('');
        setMode('bank');
      } catch {
        Alert.alert('PIN gagal disimpan', 'Coba lagi.');
      } finally {
        setBusy(false);
      }
      return;
    }

    // Login biasa
    setBusy(true);
    try {
      if (await verifyPin(pin)) {
        clearFails();
        router.replace('/beranda');
        return;
      }
      const st = await registerFail();
      setPin('');
      if (st.until > Date.now()) {
        setLockUntil(st.until);
        setNow(Date.now());
        setMessage(null);
      } else {
        setMessage(`PIN SALAH, SISA ${MAX_FAILS - st.fails} PERCOBAAN`);
      }
    } finally {
      setBusy(false);
    }
  };

  const goBeranda = () => router.replace('/beranda');

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Judul + sapaan */}
        <View style={{ gap: 10 }}>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            AYO NGOPI
          </Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {usesNumpad && mode !== 'login' ? 'Pengaturan awal 1/3' : mode === 'bank' ? 'Pengaturan awal 2/3' : mode === 'qris' ? 'Pengaturan awal 3/3' : 'Welcome ayo bekerja'}
            </Text>
          </View>
        </View>

        {/* Peran */}
        <View style={styles.roleBar}>
          <Text style={styles.roleText}>KASIR</Text>
        </View>

        {usesNumpad && (
          <>
            {/* PIN */}
            <View style={{ gap: 8 }}>
              <Text style={styles.label}>{label}</Text>
              <View>
                <View style={[styles.shadow, { top: 6, left: 6, right: -6, bottom: -6 }]} />
                <View style={styles.pinBox}>
                  <Text style={styles.pinText}>{pinDisplay}</Text>
                </View>
              </View>
              {mode === 'create' && !message && (
                <Text style={styles.hint}>PIN ini dipakai tiap kali masuk. Catat baik-baik, karena tidak bisa direset kalau lupa.</Text>
              )}
              {message && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{message}</Text>
                </View>
              )}
              {locked && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>TERLALU BANYAK SALAH. COBA LAGI {secondsLeft} DETIK</Text>
                </View>
              )}
            </View>

            {/* Numpad */}
            <View style={{ gap: 24, opacity: locked ? 0.4 : 1 }}>
              {KEYS.map((row) => (
                <View key={row.join('')} style={styles.keyRow}>
                  {row.map((k) => {
                    const special = k === 'C' || k === 'DEL';
                    return (
                      <BrutalButton
                        key={k}
                        label={k}
                        onPress={() => onKey(k)}
                        bg={special ? C.latte : C.surface}
                        fontSize={k === 'C' ? 20 : k === 'DEL' ? 16 : 24}
                        style={{ flex: 1 }}
                      />
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={{ flex: 1, minHeight: 8 }} />

            <BrutalButton label={buttonLabel} onPress={onMasuk} bg={C.accent} fontSize={22} border={4} shadow={6} />
          </>
        )}

        {mode === 'bank' && (
          <>
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>DATA REKENING (BOLEH DILEWATI)</Text>
              <Text style={styles.hint}>
                Tampil di halaman Bayar saat pelanggan memilih TRANSFER. Isi dengan data bank toko lu sendiri. Bisa diubah lagi nanti lewat tombol ATUR di Beranda.
              </Text>
            </View>
            <BankSection saveLabel="SIMPAN DAN LANJUT >>" onSaved={() => setMode('qris')} />
            <BrutalButton label="LEWATI" onPress={() => setMode('qris')} bg={C.surface} height={48} fontSize={15} shadow={4} />
          </>
        )}

        {mode === 'qris' && (
          <>
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>GAMBAR QRIS (BOLEH DILEWATI)</Text>
              <Text style={styles.hint}>
                Tampil di halaman Bayar saat pelanggan memilih QRISH. Bisa diubah lagi nanti lewat tombol ATUR di Beranda.
              </Text>
            </View>
            <QrisSection />
            <View style={{ flex: 1, minHeight: 8 }} />
            <BrutalButton label="SELESAI >>" onPress={goBeranda} bg={C.accent} fontSize={22} border={4} shadow={6} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  content: { flexGrow: 1, paddingVertical: 24, paddingHorizontal: 20, gap: 20 },

  shadow: { position: 'absolute', backgroundColor: C.ink },

  title: { fontFamily: HEADING, fontSize: 34, color: C.ink, textTransform: 'uppercase' },
  badge: { alignSelf: 'flex-start', backgroundColor: C.ink, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontFamily: MONO, fontSize: 13, color: C.bg },

  roleBar: {
    height: 52,
    borderWidth: 4,
    borderColor: C.ink,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleText: { fontFamily: MONO, fontSize: 22, color: C.ink },

  label: { fontFamily: MONO, fontSize: 13, color: C.ink },
  hint: { fontFamily: MONO_REGULAR, fontSize: 11, color: C.ink },
  pinBox: {
    height: 60,
    borderWidth: 4,
    borderColor: C.ink,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinText: { fontFamily: MONO, fontSize: 30, color: C.ink, letterSpacing: 6 },

  errorBox: { alignSelf: 'flex-start', backgroundColor: C.danger, paddingHorizontal: 8, paddingVertical: 3, marginTop: 6 },
  errorText: { fontFamily: MONO, fontSize: 12, color: '#FFFFFF' },

  keyRow: { flexDirection: 'row', gap: 10 },
});