// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

import {test as base} from '@playwright/test';
import {type OidcProvider, startOidcProvider} from '../../shared/utils/oidc-provider/index.ts';
import {WayfinderPage} from './pages/wayfinder.page.ts';

export const test = base.extend<{oidcProvider: OidcProvider; wayfinderPage: WayfinderPage}>({
  // A company's own identity provider, started only for the tests that use it.
  oidcProvider: async ({}, use) => {
    const provider = await startOidcProvider();
    await use(provider);
    await provider.close();
  },
  wayfinderPage: async ({page}, use) => {
    await use(new WayfinderPage(page));
  },
});

export {expect} from '@playwright/test';
