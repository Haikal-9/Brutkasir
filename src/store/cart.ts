// store/cart.ts — keranjang belanja yang dipakai bareng halaman Beranda dan Bayar.
// Data ada di memori: hilang kalau aplikasi di-reload.

import { useSyncExternalStore } from 'react';
import type { CartLine } from './transactions';

let cart: CartLine[] = [];
const listeners = new Set<() => void>();

function setCart(next: CartLine[]) {
  cart = next;
  listeners.forEach((l) => l());
}

// Tap produk: kalau sudah ada di keranjang qty +1, kalau belum dimasukkan dengan qty 1
export function addToCart(p: { id: string; name: string; price: number }) {
  if (cart.some((l) => l.id === p.id)) {
    setCart(cart.map((l) => (l.id === p.id ? { ...l, qty: l.qty + 1 } : l)));
  } else {
    setCart([...cart, { id: p.id, name: p.name, price: p.price, qty: 1 }]);
  }
}

// Isi jumlah langsung (misalnya 20 lewat numpad). 0 = hapus dari keranjang.
export function setQty(p: { id: string; name: string; price: number }, qty: number) {
  const n = Math.max(0, Math.floor(qty));
  if (n === 0) {
    setCart(cart.filter((l) => l.id !== p.id));
  } else if (cart.some((l) => l.id === p.id)) {
    setCart(cart.map((l) => (l.id === p.id ? { ...l, qty: n } : l)));
  } else {
    setCart([...cart, { id: p.id, name: p.name, price: p.price, qty: n }]);
  }
}

// Tombol - dan +. Kalau qty jadi 0, item otomatis hilang dari keranjang
export function changeQty(id: string, delta: number) {
  setCart(
    cart.map((l) => (l.id === id ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0)
  );
}

export function clearCart() {
  setCart([]);
}

// Dipakai saat menu dihapus dari halaman Produk, supaya tidak tertinggal di keranjang
export function removeFromCart(id: string) {
  setCart(cart.filter((l) => l.id !== id));
}

export function getCart() {
  return cart;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCart() {
  return useSyncExternalStore(subscribe, getCart, getCart);
}