// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// What Goodfind sells. Prices are in cents, so totals add up exactly; the API returns them in dollars.
export const CURRENCY = 'USD';

export const CATEGORIES = ['Kitchen', 'Home', 'Outdoors', 'Books', 'Audio'];

export const PRODUCTS = [
  { id: 'coffee-beans', name: 'House blend coffee beans, 1 kg', category: 'Kitchen', price: 1800, description: 'Medium roast whole beans with notes of cocoa and caramel.' },
  { id: 'pour-over-kettle', name: 'Pour-over kettle', category: 'Kitchen', price: 4500, description: 'A 1 litre gooseneck kettle for a slow, even pour.' },
  { id: 'ceramic-mugs', name: 'Ceramic mugs, set of 4', category: 'Kitchen', price: 3200, description: 'Stoneware mugs that hold 350 ml each. Dishwasher safe.' },
  { id: 'desk-lamp', name: 'LED desk lamp', category: 'Home', price: 3900, description: 'Dimmable, with three colour temperatures and a USB port.' },
  { id: 'wool-throw', name: 'Wool throw blanket', category: 'Home', price: 5900, description: 'A soft merino blend throw, 130 by 170 cm.' },
  { id: 'cedar-candle', name: 'Cedar scented candle', category: 'Home', price: 1450, description: 'Soy wax in a glass jar. Burns for about 40 hours.' },
  { id: 'water-bottle', name: 'Insulated water bottle', category: 'Outdoors', price: 2400, description: 'Keeps drinks cold for 24 hours or hot for 12. Holds 750 ml.' },
  { id: 'daypack', name: 'Hiking daypack, 20 L', category: 'Outdoors', price: 6900, description: 'Light and water resistant, with a padded back.' },
  { id: 'trail-socks', name: 'Trail running socks, 3 pairs', category: 'Outdoors', price: 1600, description: 'Cushioned merino socks that dry quickly.' },
  { id: 'bird-guide', name: 'Pocket guide to birds', category: 'Books', price: 2200, description: 'Five hundred species, with a map of where each one lives.' },
  { id: 'weeknight-cookbook', name: 'Weeknight cookbook', category: 'Books', price: 2800, description: 'A hundred dinners that take thirty minutes or less.' },
  { id: 'wireless-headphones', name: 'Wireless headphones', category: 'Audio', price: 12900, description: 'Noise cancelling, with 30 hours of battery life.' },
  { id: 'portable-speaker', name: 'Portable speaker', category: 'Audio', price: 7900, description: 'Waterproof, and loud enough for a small garden party.' },
];

export const dollars = (cents) => cents / 100;

export const productById = (id) => PRODUCTS.find((product) => product.id === id);

// The catalog as the API returns it, optionally only one category, or the products whose name, category or
// description contains the search text.
export function findProducts({ search, category } = {}) {
  const text = search?.trim().toLowerCase();
  return PRODUCTS
    .filter((product) => !category || product.category.toLowerCase() === category.toLowerCase())
    .filter((product) => !text || [product.name, product.category, product.description]
      .some((field) => field.toLowerCase().includes(text)))
    .map((product) => ({ ...product, price: dollars(product.price), currency: CURRENCY }));
}
