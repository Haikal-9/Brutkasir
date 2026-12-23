// store/photos.ts — foto menu dari galeri, disimpan permanen di HP (offline).
// Foto dipotong persegi, dikecilkan jadi 320px, lalu disimpan sebagai teks base64 (sekitar 20-40 KB).
// Tiap foto disimpan di kunci sendiri supaya tidak melewati batas ukuran data Android.

import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useSyncExternalStore } from "react";
import { loadJson, loadMany, removeKey, saveJson, saveRaw } from "./persist";

const INDEX_KEY = "ayongopi:photoindex";
const PREFIX = "ayongopi:photo:";
const PHOTO_SIZE = 320;

let photos: Record<string, string> = {}; // id menu -> data URI foto
let hydrated = false; // simpan ke HP baru boleh setelah data lama selesai dibaca
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

async function hydrate() {
  const ids = await loadJson<string[]>(INDEX_KEY, []);
  const raws = await loadMany(ids.map((id) => PREFIX + id));
  const loaded: Record<string, string> = {};
  ids.forEach((id, i) => {
    const raw = raws[i];
    if (raw) loaded[id] = raw;
  });
  photos = { ...loaded, ...photos };
  hydrated = true;
  emit();
}
hydrate();

export function setPhoto(id: string, dataUri: string) {
  photos = { ...photos, [id]: dataUri };
  if (hydrated) {
    saveRaw(PREFIX + id, dataUri);
    saveJson(INDEX_KEY, Object.keys(photos));
  }
  emit();
}

export function removePhoto(id: string) {
  if (!(id in photos)) return;
  const next = { ...photos };
  delete next[id];
  photos = next;
  if (hydrated) {
    removeKey(PREFIX + id);
    saveJson(INDEX_KEY, Object.keys(photos));
  }
  emit();
}

// Kecilkan dan kompres gambar. Mencoba API baru expo-image-manipulator dulu, lalu yang lama.
async function shrink(
  uri: string,
  size: number,
  compress: number,
): Promise<string> {
  const IM: any = ImageManipulator;
  const options = { compress, format: IM.SaveFormat.JPEG, base64: true };
  if (IM.ImageManipulator?.manipulate) {
    const ctx = IM.ImageManipulator.manipulate(uri);
    ctx.resize({ width: size });
    const image = await ctx.renderAsync();
    const out = await image.saveAsync(options);
    return `data:image/jpeg;base64,${out.base64}`;
  }
  const out = await IM.manipulateAsync(
    uri,
    [{ resize: { width: size } }],
    options,
  );
  return `data:image/jpeg;base64,${out.base64}`;
}

// Buka galeri lalu kecilkan gambarnya. null = dibatalkan.
// square = dipotong persegi (foto menu); kalau false, pemotongan bebas (misalnya untuk QRIS).
export async function pickImage(opts: {
  square: boolean;
  size: number;
  quality: number;
}): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    ...(opts.square ? { aspect: [1, 1] as [number, number] } : {}),
    quality: 1,
  });
  if (res.canceled || !res.assets?.[0]) return null;
  return shrink(res.assets[0].uri, opts.size, opts.quality);
}

// Foto menu: persegi, 320px
export function pickPhoto(): Promise<string | null> {
  return pickImage({ square: true, size: PHOTO_SIZE, quality: 0.6 });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return photos;
}

export function usePhotos() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
