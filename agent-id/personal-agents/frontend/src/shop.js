// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// The catalog and the customer's cart and orders, which the Shop, Cart and Orders tabs share, so each shows what the
// others changed. Each tab reads what it shows again when it opens, so it also shows what an assistant changed.
import { reactive } from 'vue';
import * as api from './api.js';
import { notifyError } from './toasts.js';

// How each product is drawn: its own icon on its category's colour. A product with no icon of its own gets its
// category's.
export const CATEGORY_ICONS = { Kitchen: 'cup', Home: 'home', Outdoors: 'mountain', Books: 'book', Audio: 'headphones' };
export const PRODUCT_ICONS = {
  'coffee-beans': 'beans', 'pour-over-kettle': 'kettle', 'ceramic-mugs': 'cup',
  'desk-lamp': 'lamp', 'wool-throw': 'blanket', 'cedar-candle': 'candle',
  'water-bottle': 'bottle', daypack: 'backpack', 'trail-socks': 'socks',
  'bird-guide': 'bird', 'weeknight-cookbook': 'bookOpen',
  'wireless-headphones': 'headphones', 'portable-speaker': 'speaker',
};

// The most of one product the shop lets a cart hold (MAX_QUANTITY in backend/store.mjs).
export const MAX_QUANTITY = 10;

export const money = (value, currency) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);

export function createShop(session) {
  // busy is set while a change to the cart or an order is on its way, so the buttons that make one wait for it.
  // errors holds why the products, the cart or the orders could not be read, which their tab shows in their place.
  const state = reactive({
    products: [], categories: [], cart: null, orders: null, busy: false,
    errors: { products: '', cart: '', orders: '' },
  });

  // run makes a change, and on failure shows a notification and returns null.
  async function run(failure, call) {
    try {
      return await call();
    } catch (err) {
      notifyError(failure, err.message);
      return null;
    }
  }

  async function change(failure, call) {
    state.busy = true;
    try {
      return await run(failure, call);
    } finally {
      state.busy = false;
    }
  }

  // read reads what a tab shows, and keeps the error when it cannot.
  async function read(what, failure, call) {
    try {
      await call();
      state.errors[what] = '';
    } catch (err) {
      state.errors[what] = `${failure}: ${err.message}`;
    }
  }

  const keepCart = async (call) => {
    state.cart = (await call()).cart;
    return state.cart;
  };

  return {
    state,
    loadProducts: () => read('products', 'Could not load the products', async () => {
      Object.assign(state, await api.getProducts(session));
    }),
    loadCart: () => read('cart', 'Could not load your cart', () => keepCart(() => api.getCart(session))),
    loadOrders: () => read('orders', 'Could not load your orders', async () => {
      state.orders = (await api.getOrders(session)).orders;
    }),
    add: (productId, quantity = 1) => change('Could not add it to your cart',
      () => keepCart(() => api.addToCart(session, productId, quantity))),
    setQuantity: (productId, quantity) => change('Could not change your cart',
      () => keepCart(() => api.setCartQuantity(session, productId, quantity))),
    // placeOrder orders the cart, and returns the order. The shop empties the cart.
    placeOrder: () => change('Could not place the order', async () => {
      const { order } = await api.placeOrder(session);
      state.orders = [order, ...(state.orders ?? [])];
      await keepCart(() => api.getCart(session));
      return order;
    }),
  };
}
