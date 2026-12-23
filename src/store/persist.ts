// store/persist.ts — penyimpanan permanen offline (di HP) memakai AsyncStorage.
// Dipakai oleh products.ts dan transactions.ts. Semua penulisan diantre satu per satu
// supaya urutannya tidak tertukar.

import AsyncStorage from "@react-native-async-storage/async-storage";

let queue: Promise<unknown> = Promise.resolve();

function enqueue(job: () => Promise<unknown>) {
  queue = queue.then(job).catch(() => {
    // Gagal menyimpan tidak boleh membuat aplikasi crash; data di memori tetap jalan.
  });
}

export function saveRaw(key: string, value: string) {
  enqueue(() => AsyncStorage.setItem(key, value));
}

export function removeKey(key: string) {
  enqueue(() => AsyncStorage.removeItem(key));
}

export async function loadRaw(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function loadMany(keys: string[]): Promise<(string | null)[]> {
  if (keys.length === 0) return [];
  try {
    const pairs = await AsyncStorage.multiGet(keys);
    return pairs.map(([, v]) => v);
  } catch {
    return keys.map(() => null);
  }
}

export async function loadJson<T>(key: string, fallback: T): Promise<T> {
  const raw = await loadRaw(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown) {
  saveRaw(key, JSON.stringify(value));
}
