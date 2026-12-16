// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// The signed-in user, and how the sections call APIs with their token, taken from the ThunderID Vue SDK. A shell
// component calls provideSession() under its ThunderIDProvider; everything below it calls useSession().
import { inject, provide, ref, watch } from 'vue';
import { useThunderID } from '@thunderid/vue';
import { userFrom } from './auth.js';
import { notifyError } from './toasts.js';

const KEY = Symbol('shop-session');

export function provideSession() {
  const { isSignedIn, isLoading, signOut, getGrantedPermissions, getDecodedIdToken, http } = useThunderID();
  const session = ref(null);
  const user = ref(null);

  // The SDK keeps the tokens. request() sends a call with the current access token, and when the call is refused
  // with 401, the SDK refreshes the token and sends it again, so the session outlives its first access token.
  const request = (requestConfig) => http.request(requestConfig);

  watch(isSignedIn, async (signedIn) => {
    if (!signedIn) {
      session.value = null;
      user.value = null;
      return;
    }
    try {
      const [idClaims, grantedPermissions] = await Promise.all([getDecodedIdToken(), getGrantedPermissions()]);
      session.value = { request };
      user.value = userFrom(idClaims, grantedPermissions);
    } catch (err) {
      notifyError('Sign-in failed', err.message);
    }
  }, { immediate: true });

  const state = { isSignedIn, isLoading, signOut, session, user };
  provide(KEY, state);
  return state;
}

export const useSession = () => inject(KEY);

