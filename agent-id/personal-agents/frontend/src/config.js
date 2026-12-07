// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// The portal's settings. Most come from the sample's .env, which vite.config.js passes in:
//   thunderidUrl    ThunderID, which the SDK calls directly (the `cors` server config allows the portal's origin)
//   clientId        the Goodfind Portal application's OAuth client ID
//   applicationId   the Goodfind Portal application's ID, whose registration flow the portal runs
//   shopResource    the shop API's resource identifier, which customers sign in for
//   agentPort       the port the assistant's toolkit serves its sign-in callback on
// The permissions a customer signs in with: their cart, their orders, and placing orders.
export const SHOP_PERMISSIONS = ['cart:manage', 'orders:view', 'orders:place'];

export const config = {
  ...__SHOP_PORTAL_CONFIG__,
  scopes: ['openid', 'profile', 'email', ...SHOP_PERMISSIONS],
};
