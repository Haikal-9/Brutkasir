// components/store-setup.tsx — isian data toko yang dipakai di dua tempat:
//   1) Layar Login saat pertama kali (setelah bikin PIN)
//   2) Pop-up PENGATURAN di Beranda (tombol ATUR)
// Isinya: Field (kotak isian), BankSection (rekening transfer), QrisSection (gambar QRIS dari galeri).
// Data disimpan lewat store/settings.ts, dan dipakai halaman Bayar.

import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { pickImage } from "../store/photos";
import { removeQris, saveBank, setQris, useSettings } from "../store/settings";
import { BrutalButton, C, MONO, MONO_REGULAR } from "./brutal";

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#8A7767"
        style={styles.input}
        {...props}
      />
    </View>
  );
}

// Nama bank, nomor rekening, atas nama. Diisi sendiri oleh pemilik toko.
export function BankSection({
  onSaved,
  saveLabel = "SIMPAN REKENING",
}: {
  onSaved?: () => void;
  saveLabel?: string;
}) {
  const settings = useSettings();
  const [bankName, setBankName] = useState(settings.bankName);
  const [number, setNumber] = useState(settings.accountNumber);
  const [holder, setHolder] = useState(settings.accountName);

  // Isi ulang kalau data tersimpan baru selesai dibaca
  useEffect(() => {
    setBankName(settings.bankName);
    setNumber(settings.accountNumber);
    setHolder(settings.accountName);
  }, [settings.bankName, settings.accountNumber, settings.accountName]);

  const onSave = () => {
    const b = bankName.trim();
    const n = number.replace(/\D/g, "");
    const h = holder.trim();
    if (!b && !n && !h) {
      saveBank({ bankName: "", accountNumber: "", accountName: "" });
      Alert.alert("Rekening dikosongkan", "Data rekening dihapus.");
      onSaved?.();
      return;
    }
    if (!b || !n || !h) {
      Alert.alert(
        "Data belum lengkap",
        "Isi nama bank, nomor rekening, dan atas nama.",
      );
      return;
    }
    if (n.length < 6) {
      Alert.alert(
        "Nomor rekening terlalu pendek",
        "Cek lagi nomor rekeningnya.",
      );
      return;
    }
    saveBank({ bankName: b, accountNumber: n, accountName: h });
    setNumber(n);
    Alert.alert(
      "Rekening disimpan",
      "Akan tampil di halaman Bayar saat metode TRANSFER.",
    );
    onSaved?.();
  };

  return (
    <View style={{ gap: 14 }}>
      <Field
        label="NAMA BANK"
        value={bankName}
        onChangeText={setBankName}
        placeholder="Contoh: BCA / BRI / DANA"
      />
      <Field
        label="NOMOR REKENING"
        value={number}
        onChangeText={(t) => setNumber(t.replace(/\D/g, ""))}
        placeholder="1234567890"
        keyboardType="number-pad"
        maxLength={20}
      />
      <Field
        label="ATAS NAMA"
        value={holder}
        onChangeText={setHolder}
        placeholder="Nama pemilik rekening"
      />
      <BrutalButton
        label={saveLabel}
        onPress={onSave}
        bg={C.accent}
        height={52}
        fontSize={15}
        border={4}
        shadow={5}
      />
    </View>
  );
}

// Gambar QRIS toko, dipilih dari galeri (misalnya screenshot QRIS dari aplikasi bank atau e-wallet)
export function QrisSection() {
  const { qris } = useSettings();
  const [busy, setBusy] = useState(false);

  const onPick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await pickImage({ square: false, size: 800, quality: 0.85 });
      if (uri) setQris(uri);
    } catch {
      Alert.alert("Gambar gagal dipilih", "Coba lagi, atau pilih gambar lain.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.qrBox}>
        {qris ? (
          <Image
            source={{ uri: qris }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="contain"
          />
        ) : (
          <Text style={styles.qrHint}>BELUM ADA QRIS</Text>
        )}
      </View>
      <Text style={styles.note}>
        Pilih gambar QRIS toko dari galeri, lalu potong sampai kodenya saja
        supaya mudah discan pelanggan.
      </Text>
      <BrutalButton
        label={
          busy
            ? "MEMPROSES..."
            : qris
              ? "GANTI GAMBAR QRIS"
              : "PILIH GAMBAR QRIS"
        }
        onPress={onPick}
        bg={C.accent}
        height={52}
        fontSize={15}
        border={4}
        shadow={5}
      />
      {qris ? (
        <BrutalButton
          label="HAPUS QRIS"
          onPress={removeQris}
          bg={C.surface}
          height={44}
          fontSize={13}
          shadow={4}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: MONO, fontSize: 12, color: C.ink },
  input: {
    height: 48,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    paddingHorizontal: 12,
    fontFamily: MONO,
    fontSize: 14,
    color: C.ink,
  },
  qrBox: {
    alignSelf: "center",
    width: 200,
    height: 200,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  qrHint: { fontFamily: MONO_REGULAR, fontSize: 11, color: C.ink },
  note: { fontFamily: MONO_REGULAR, fontSize: 11, color: C.ink },
});
