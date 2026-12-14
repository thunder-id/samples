// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/** Thin wrapper over the server's `/sessions` endpoint. */

import {sendOk} from '../api-request/index.ts';

/**
 * Revokes every live session of the user, as an administrator who signs them out everywhere. The
 * user's single sign-on session ends, and with it every device secret that carries it.
 */
export async function revokeUserSessions(userId: string): Promise<void> {
  await sendOk('DELETE', `/sessions?userId=${encodeURIComponent(userId)}`);
}
