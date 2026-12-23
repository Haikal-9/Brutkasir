// components/brutal.tsx — warna, font, dan tombol brutalism yang dipakai semua halaman

import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";

export const C = {
  bg: "#F3E9D8", // krem
  surface: "#FFF8EC", // krem terang
  ink: "#1E120B", // espresso
  accent: "#FF6B35", // karamel
  latte: "#C8A27A", // latte
  danger: "#D62828", // cabai
};

export const MONO = "SpaceMono_700Bold";
export const MONO_REGULAR = "SpaceMono_400Regular";
export const HEADING = "SpaceGrotesk_700Bold";

// 15000 -> "Rp.15k", 2000 -> "Rp.2k", 17500 -> "Rp.17.500"
export function rupiah(n: number, suffix: "k" | "K" = "k") {
  if (n === 0) return "Rp.0";
  if (n % 1000 === 0) return `Rp.${n / 1000}${suffix}`;
  return `Rp.${n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

type BrutalButtonProps = {
  label: string;
  onPress: () => void;
  bg?: string;
  color?: string;
  height?: number;
  fontSize?: number;
  border?: number;
  shadow?: number;
  style?: ViewStyle;
};

// Tombol brutalism: border tebal + bayangan keras (offset, tanpa blur).
// Saat ditekan, tombol "masuk" ke bayangannya.
export function BrutalButton({
  label,
  onPress,
  bg = C.surface,
  color = C.ink,
  height = 64,
  fontSize = 24,
  border = 3,
  shadow = 4,
  style,
}: BrutalButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[{ height }, style]}
    >
      {({ pressed }) => (
        <View style={{ flex: 1 }}>
          {!pressed && (
            <View
              style={[
                styles.shadow,
                { top: shadow, left: shadow, right: -shadow, bottom: -shadow },
              ]}
            />
          )}
          <View
            style={[
              styles.face,
              {
                backgroundColor: bg,
                borderWidth: border,
                transform: [
                  { translateX: pressed ? shadow : 0 },
                  { translateY: pressed ? shadow : 0 },
                ],
              },
            ]}
          >
            <Text style={{ fontFamily: MONO, fontSize, color }}>{label}</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  shadow: { position: "absolute", backgroundColor: C.ink },
  face: {
    flex: 1,
    borderColor: C.ink,
    alignItems: "center",
    justifyContent: "center",
  },
});
