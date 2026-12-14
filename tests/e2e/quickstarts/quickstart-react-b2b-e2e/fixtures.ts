// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

import {test as base} from '@playwright/test';
import {B2BQuickstartPage} from '../../shared/pages/b2b-quickstart.page.ts';
import {type OidcProvider, startOidcProvider} from '../../shared/utils/oidc-provider/index.ts';

export const test = base.extend<{b2bPage: B2BQuickstartPage; oidcProvider: OidcProvider}>({
  b2bPage: async ({page}, use) => {
    await use(new B2BQuickstartPage(page));
  },
  // A company's own identity provider, started only for the tests that use it.
  oidcProvider: async ({}, use) => {
    const provider = await startOidcProvider();
    await use(provider);
    await provider.close();
  },
});

export {expect} from '@playwright/test';
