// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// Sign-in, sign-out and the session are the ThunderID Vue SDK's job (see session.js). This describes the
// signed-in user from what the SDK gives.
import { SHOP_PERMISSIONS } from './config.js';

// userFrom describes the signed-in user from the ID token's claims, whose subject is the user's ID, and the
// permissions the access token grants.
export function userFrom(idClaims, grantedPermissions) {
  return {
    id: idClaims.sub,
    username: idClaims.username ?? idClaims.name,
    givenName: idClaims.given_name,
    familyName: idClaims.family_name,
    email: idClaims.email,
    permissions: grantedPermissions.filter((p) => SHOP_PERMISSIONS.includes(p)),
  };
}
