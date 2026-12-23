// store/products.ts — daftar menu (produk) yang dipakai bareng halaman Produk, Beranda, dan Bayar.
// Awalnya kosong: menu baru muncul setelah ditambah lewat halaman Produk.
// Menu tidak punya stok: kafe membuat minuman dari bahan, jadi menu selalu bisa dijual.
// Data disimpan permanen di HP (AsyncStorage), jadi tetap ada walau aplikasi ditutup.

import { useSyncExternalStore } from "react";
import { loadJson, saveJson } from "./persist";

export type Category = "Makanan" | "Minuman";

export type Product = {
  id: string;
  name: string;
  category: Category;
  price: number;
};

const STORAGE_KEY = "ayongopi:products";

let products: Product[] = [];
let counter = 1;
let hydrated = false; // simpan ke HP baru boleh setelah data lama selesai dibaca
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function setProducts(next: Product[]) {
  products = next;
  if (hydrated) saveJson(STORAGE_KEY, products);
  emit();
}

// Baca menu yang tersimpan saat aplikasi dibuka
async function hydrate() {
  const saved = await loadJson<Product[]>(STORAGE_KEY, []);
  if (Array.isArray(saved) && saved.length > 0) products = saved;
  hydrated = true;
  emit();
}
hydrate();

// Mengembalikan id menu baru (dipakai untuk menyimpan fotonya)
export function addProduct(input: Omit<Product, "id">): string {
  const id = `p${Date.now()}-${counter++}`;
  setProducts([...products, { ...input, id }]);
  return id;
}

export function deleteProduct(id: string) {
  setProducts(products.filter((p) => p.id !== id));
}

export function getProducts() {
  return products;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useProducts() {
  return useSyncExternalStore(subscribe, getProducts, getProducts);
}
