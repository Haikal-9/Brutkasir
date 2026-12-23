// store/pin.ts — PIN login yang dibuat sendiri oleh pemilik, disimpan terenkripsi di HP
// (expo-secure-store: Android Keystore / iOS Keychain), bukan di dalam kode.
// Tidak ada cara reset kalau lupa PIN (aplikasi offline): satu-satunya jalan adalah hapus data aplikasi.

import * as SecureStore from 'expo-secure-store';
import { loadJson, saveJson } from './persist';

const PIN_KEY = 'ayongopi.pin';
const LOCK_KEY = 'ayongopi:lock';

export const PIN_LENGTH = 4;
export const MAX_FAILS = 5; // salah sebanyak ini -> dikunci sementara
export const LOCK_SECONDS = 120;

export async function hasPin(): Promise<boolean> {
  try {
    return !!(await SecureStore.getItemAsync(PIN_KEY));
  } catch {
    return false;
  }
}

export async function verifyPin(pin: string): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(PIN_KEY)) === pin;
  } catch {
    return false;
  }
}

export async function setPin(pin: string): Promise<void> {
  await SecureStore.setItemAsync(PIN_KEY, pin);
}

// ---- Kunci sementara setelah terlalu banyak PIN salah (tetap berlaku walau aplikasi ditutup) ----
export type LockState = { fails: number; until: number };

export async function getLockState(): Promise<LockState> {
  const s = await loadJson<LockState>(LOCK_KEY, { fails: 0, until: 0 });
  return { fails: s.fails ?? 0, until: s.until ?? 0 };
}

// Dipanggil tiap PIN salah. Mengembalikan keadaan terbaru.
export async function registerFail(): Promise<LockState> {
  const cur = await getLockState();
  const fails = cur.fails + 1;
  const next: LockState =
    fails >= MAX_FAILS ? { fails: 0, until: Date.now() + LOCK_SECONDS * 1000 } : { fails, until: 0 };
  saveJson(LOCK_KEY, next);
  return next;
}

export function clearFails() {
  saveJson(LOCK_KEY, { fails: 0, until: 0 });
}