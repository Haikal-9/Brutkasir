// store/settings.ts — pengaturan toko: rekening transfer dan gambar QRIS.
// Disimpan permanen di HP (AsyncStorage). QRIS disimpan di kunci sendiri karena ukurannya lebih besar.

import { useSyncExternalStore } from "react";
import { loadJson, loadRaw, removeKey, saveJson, saveRaw } from "./persist";

export type Settings = {
  bankName: string;
  accountNumber: string;
  accountName: string;
  qris: string | null; // data URI gambar QRIS
};

const KEY = "ayongopi:settings";
const QRIS_KEY = "ayongopi:qris";

let state: Settings = {
  bankName: "",
  accountNumber: "",
  accountName: "",
  qris: null,
};
let hydrated = false; // simpan ke HP baru boleh setelah data lama selesai dibaca
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

async function hydrate() {
  const saved = await loadJson<Partial<Settings>>(KEY, {});
  const qris = await loadRaw(QRIS_KEY);
  state = {
    bankName: saved.bankName ?? "",
    accountNumber: saved.accountNumber ?? "",
    accountName: saved.accountName ?? "",
    qris: qris ?? null,
  };
  hydrated = true;
  emit();
}
hydrate();

export function saveBank(bank: {
  bankName: string;
  accountNumber: string;
  accountName: string;
}) {
  state = { ...state, ...bank };
  if (hydrated) saveJson(KEY, bank);
  emit();
}

export function setQris(dataUri: string) {
  state = { ...state, qris: dataUri };
  if (hydrated) saveRaw(QRIS_KEY, dataUri);
  emit();
}

export function removeQris() {
  state = { ...state, qris: null };
  if (hydrated) removeKey(QRIS_KEY);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
