// components/settings-modal.tsx — pop-up PENGATURAN di Beranda (bukan halaman baru).
// Isi: data rekening, gambar QRIS, ubah PIN, dan tombol kunci aplikasi.

import { useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { setPin, verifyPin } from "../store/pin";
import { BrutalButton, C, HEADING, MONO } from "./brutal";
import { BankSection, Field, QrisSection } from "./store-setup";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionBar}>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

export function SettingsModal({
  visible,
  onClose,
  onLock,
}: {
  visible: boolean;
  onClose: () => void;
  onLock: () => void;
}) {
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [newPin2, setNewPin2] = useState("");
  const digits = (t: string) => t.replace(/\D/g, "");

  const onChangePin = async () => {
    if (oldPin.length < 4 || newPin.length < 4 || newPin2.length < 4) {
      Alert.alert("PIN belum lengkap", "Semua PIN harus 4 angka.");
      return;
    }
    if (newPin !== newPin2) {
      Alert.alert(
        "PIN baru tidak sama",
        "Ulangi PIN baru dengan angka yang sama.",
      );
      return;
    }
    if (!(await verifyPin(oldPin))) {
      Alert.alert("PIN lama salah", "Cek lagi PIN lama lu.");
      return;
    }
    try {
      await setPin(newPin);
      setOldPin("");
      setNewPin("");
      setNewPin2("");
      Alert.alert("PIN diubah", "Pakai PIN baru saat login berikutnya.");
    } catch {
      Alert.alert("PIN gagal disimpan", "Coba lagi.");
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Tutup pengaturan"
        />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>PENGATURAN</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup"
            >
              <Text style={styles.close}>TUTUP</Text>
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ gap: 20, paddingBottom: 28 }}
            keyboardShouldPersistTaps="handled"
          >
            <Section title="REKENING TRANSFER">
              <BankSection />
            </Section>

            <Section title="QRIS">
              <QrisSection />
            </Section>

            <Section title="UBAH PIN">
              <Field
                label="PIN LAMA"
                value={oldPin}
                onChangeText={(t) => setOldPin(digits(t))}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                placeholder="****"
              />
              <Field
                label="PIN BARU (4 ANGKA)"
                value={newPin}
                onChangeText={(t) => setNewPin(digits(t))}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                placeholder="****"
              />
              <Field
                label="ULANGI PIN BARU"
                value={newPin2}
                onChangeText={(t) => setNewPin2(digits(t))}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                placeholder="****"
              />
              <BrutalButton
                label="UBAH PIN"
                onPress={onChangePin}
                bg={C.accent}
                height={52}
                fontSize={15}
                border={4}
                shadow={5}
              />
              <Text style={styles.note}>
                Kalau lupa PIN, tidak ada cara reset. Satu-satunya jalan adalah
                hapus data aplikasi, dan itu menghapus semua menu dan transaksi.
              </Text>
            </Section>

            <BrutalButton
              label="KUNCI APLIKASI"
              onPress={onLock}
              bg={C.latte}
              height={52}
              fontSize={15}
              border={4}
              shadow={5}
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(30,18,11,0.55)",
  },
  sheet: {
    maxHeight: "90%",
    backgroundColor: C.bg,
    borderTopWidth: 4,
    borderColor: C.ink,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sheetTitle: { fontFamily: HEADING, fontSize: 24, color: C.ink },
  close: {
    fontFamily: MONO,
    fontSize: 14,
    color: C.ink,
    textDecorationLine: "underline",
  },

  section: { borderWidth: 3, borderColor: C.ink, backgroundColor: C.bg },
  sectionBar: {
    backgroundColor: C.ink,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sectionTitle: { fontFamily: MONO, fontSize: 13, color: C.bg },
  sectionBody: { padding: 14, gap: 14 },
  note: { fontFamily: "SpaceMono_400Regular", fontSize: 11, color: C.ink },
});
