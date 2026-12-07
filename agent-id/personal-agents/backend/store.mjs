// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// Each customer's cart and orders, kept in data/shop.json and keyed by the ThunderID user ID. The first time the shop
// sees a customer, it gives them an empty cart and one delivered order, so there is a history to ask about. Orders are
// charged to the customer's saved card; no real payment is taken. Every amount the shop returns carries its currency.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURRENCY, dollars, productById } from './catalog.mjs';

const file = join(dirname(fileURLToPath(import.meta.url)), 'data', 'shop.json');
// The most of one product a cart holds.
export const MAX_QUANTITY = 10;
const SAVED_CARD = 'Visa ending 4242';
const FIRST_ORDER_NUMBER = 1001;
const DAY_MS = 24 * 60 * 60 * 1000;

function load() {
  if (!existsSync(file)) {
    return {};
  }
  return JSON.parse(readFileSync(file, 'utf8'));
}

function save(customers) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(customers, null, 2)}\n`);
}

// orderFrom makes an order of cart lines, with each product's name and price as they are when it is placed.
function orderFrom(number, lines, { placedAt = new Date().toISOString(), status = 'Placed', agentId } = {}) {
  const items = lines.map(({ productId, quantity }) => {
    const product = productById(productId);
    return { productId, name: product.name, price: product.price, quantity };
  });
  return {
    id: `SO-${number}`,
    placedAt,
    status,
    items,
    total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    currency: CURRENCY,
    paidWith: SAVED_CARD,
    // Set when a personal agent placed the order for the owner.
    viaAgent: agentId ?? undefined,
  };
}

function customerFor(customers, userId) {
  if (!customers[userId]) {
    const firstOrder = [{ productId: 'coffee-beans', quantity: 2 }, { productId: 'ceramic-mugs', quantity: 1 }];
    customers[userId] = {
      cart: [],
      orders: [orderFrom(FIRST_ORDER_NUMBER, firstOrder, {
        placedAt: new Date(Date.now() - 21 * DAY_MS).toISOString(),
        status: 'Delivered',
      })],
    };
  }
  return customers[userId];
}

// The cart and orders as the API returns them, with prices in dollars.
function cartView(cart) {
  const cents = cart.reduce((sum, line) => sum + productById(line.productId).price * line.quantity, 0);
  return {
    items: cart.map(({ productId, quantity, viaAgent }) => {
      const { name, category, price } = productById(productId);
      return { productId, name, category, price: dollars(price), quantity, lineTotal: dollars(price * quantity), viaAgent };
    }),
    itemCount: cart.reduce((sum, line) => sum + line.quantity, 0),
    total: dollars(cents),
    currency: CURRENCY,
  };
}

const orderView = (order) => ({
  ...order,
  items: order.items.map((item) => ({ ...item, price: dollars(item.price) })),
  total: dollars(order.total),
});

// change reads the customer, applies a change that returns the result or { error }, and saves it if it worked.
function change(userId, apply) {
  const customers = load();
  const result = apply(customerFor(customers, userId));
  if (!result.error) {
    save(customers);
  }
  return result;
}

// read reads the customer and returns what view makes of them. It saves only a customer the shop has not seen
// before, with their first cart and order.
function read(userId, view) {
  const customers = load();
  const isNew = !customers[userId];
  const result = view(customerFor(customers, userId));
  if (isNew) {
    save(customers);
  }
  return result;
}

export const cartFor = (userId) => read(userId, (customer) => ({ cart: cartView(customer.cart) }));

export const ordersFor = (userId) => read(userId, (customer) => ({ orders: customer.orders.map(orderView) }));

// setLine sets how many of a product the cart holds, and takes it out at 0. A line a personal agent changed last
// carries its ID, so the owner sees what their assistant put in the cart.
function setLine(customer, { productId, quantity, agentId }) {
  if (!productById(productId)) {
    return { error: `there is no product ${productId}` };
  }
  if (quantity > MAX_QUANTITY) {
    return { error: `the cart holds at most ${MAX_QUANTITY} of each product` };
  }
  const line = customer.cart.find((item) => item.productId === productId);
  if (quantity === 0) {
    customer.cart = customer.cart.filter((item) => item !== line);
  } else if (line) {
    Object.assign(line, { quantity, viaAgent: agentId ?? undefined });
  } else {
    customer.cart.push({ productId, quantity, viaAgent: agentId ?? undefined });
  }
  return { cart: cartView(customer.cart) };
}

export const addToCart = (userId, { productId, quantity, agentId }) => change(userId, (customer) => {
  const current = customer.cart.find((line) => line.productId === productId)?.quantity ?? 0;
  return setLine(customer, { productId, quantity: current + quantity, agentId });
});

export const setCartQuantity = (userId, line) => change(userId, (customer) => setLine(customer, line));

// placeOrder orders everything in the cart, charged to the saved card, and empties the cart.
export const placeOrder = (userId, { agentId }) => change(userId, (customer) => {
  if (!customer.cart.length) {
    return { error: 'the cart is empty' };
  }
  const order = orderFrom(FIRST_ORDER_NUMBER + customer.orders.length, customer.cart, { agentId });
  customer.orders.unshift(order);
  customer.cart = [];
  return { order: orderView(order) };
});
