// components/bottom-nav.tsx — navigasi bawah (Beranda / Produk / Laporan) yang dipakai semua halaman utama

import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { C, MONO } from "./brutal";

export type NavTab = "BERANDA" | "PRODUK" | "LAPORAN";

const ITEMS = [
  { label: "BERANDA", route: "/beranda" },
  { label: "PRODUK", route: "/produk" },
  { label: "LAPORAN", route: "/laporan" },
] as const;

export function BottomNav({ active }: { active: NavTab }) {
  const router = useRouter();

  return (
    <SafeAreaView edges={["bottom"]} style={{ backgroundColor: C.bg }}>
      <View style={styles.nav}>
        {ITEMS.map((it, i) => {
          const isActive = it.label === active;
          return (
            <Pressable
              key={it.label}
              onPress={() => {
                if (!isActive) router.replace(it.route);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              style={[
                styles.item,
                i > 0 && { borderLeftWidth: 3, borderLeftColor: C.ink },
                { backgroundColor: isActive ? C.accent : C.bg },
              ]}
            >
              <View
                style={[styles.icon, isActive && { backgroundColor: C.ink }]}
              />
              <Text style={styles.text}>{it.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  nav: {
    height: 64,
    flexDirection: "row",
    borderTopWidth: 4,
    borderTopColor: C.ink,
  },
  item: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4 },
  icon: { width: 18, height: 18, borderWidth: 3, borderColor: C.ink },
  text: { fontFamily: MONO, fontSize: 12, color: C.ink },
});
