// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * b2b/wayfinder-enterprise-nextjs - enterprise SSO through a company's own identity provider: the
 * admin adds an OpenID Connect connection on Enterprise SSO and selects it, a first-time employee
 * joins as a member, and the admin's own email links to the admin account once. The identity
 * provider is the tests' own (shared/utils/oidc-provider), on a local port, so the server needs
 * `server.allow_private_addresses: true`. Every run registers a new company; it stays on the server.
 *
 * Needs the sample's defaultResourceServer server config (its tokens carry the Wayfinder
 * permissions only through it), so it cannot run with E2E_SKIP_SERVER_CONFIGS=true.
 */

import {SampleApps, sampleAppUrl} from '../../../shared/apps.ts';
import {Timeouts} from '../../../shared/constants/timeouts.ts';
import {type Company, newCompany} from '../../../shared/pages/b2b-gate.page.ts';
import type {OidcProvider} from '../../../shared/utils/oidc-provider/index.ts';
import {expect, test} from '../fixtures.ts';
import type {WayfinderPage} from '../pages/wayfinder.page.ts';

const appUrl = sampleAppUrl(SampleApps.WAYFINDER_ENTERPRISE_NEXTJS);

test.describe('b2b/wayfinder-enterprise-nextjs - Enterprise SSO', () => {
  let company: Company;

  test.beforeEach(async ({wayfinderPage}) => {
    company = newCompany('wayfinder-sso');
    await wayfinderPage.goto(appUrl);
    await wayfinderPage.clickSignInButton();
    await wayfinderPage.registerCompany(company);
    await wayfinderPage.verifyAdminWorkspace(company.name);
  });

  /** The admin adds the identity provider, selects it for the company, and signs out. */
  async function connectIdentityProvider(wayfinderPage: WayfinderPage, oidcProvider: OidcProvider): Promise<void> {
    const name = `${company.handle} SSO`;
    await wayfinderPage.openAdminPage('Enterprise SSO');
    await wayfinderPage.addEnterpriseConnection({...oidcProvider, name});
    await wayfinderPage.useEnterpriseConnection(name);
    await wayfinderPage.logout();
  }

  /** Signs in through the company's identity provider as the given email. */
  async function signInWithSso(wayfinderPage: WayfinderPage, email: string): Promise<void> {
    await wayfinderPage.goto(appUrl);
    await wayfinderPage.clickSignInButton();
    await wayfinderPage.signInWithEnterpriseSso(company.handle);
    await wayfinderPage.signInAtIdentityProvider(email);
  }

  test('TC001: a first-time employee signs in through the company identity provider and joins as a member', async ({
    oidcProvider,
    page,
    wayfinderPage,
  }) => {
    const employeeEmail = `employee-${company.handle}@example.com`;
    await connectIdentityProvider(wayfinderPage, oidcProvider);

    await signInWithSso(wayfinderPage, employeeEmail);
    await wayfinderPage.verifyMemberWorkspace(company.name);
    await expect(page.locator('.member-header')).toContainText(employeeEmail);
    // The flow provisions the employee with the member role, which carries the booking scopes.
    await wayfinderPage.searchFlights('Colombo', 'Singapore');
    await expect(wayfinderPage.flightCard(268)).toBeVisible();
  });

  test('TC002: the admin email links to the admin account once, and later enterprise sign-ins skip that step', async ({
    oidcProvider,
    wayfinderPage,
  }) => {
    await connectIdentityProvider(wayfinderPage, oidcProvider);

    await test.step('the first enterprise sign-in asks for the account password, then keeps the admin role', async () => {
      await signInWithSso(wayfinderPage, company.email);
      await wayfinderPage.linkExistingAccount(company.username, company.password);
      await wayfinderPage.verifyAdminWorkspace(company.name);
      await wayfinderPage.logout();
    });

    await test.step('the next enterprise sign-in lands in the admin workspace without asking', async () => {
      await signInWithSso(wayfinderPage, company.email);
      await wayfinderPage.verifyAdminWorkspace(company.name);
    });
  });

  test('TC003: enterprise SSO for a company with no identity provider says none is set up', async ({
    page,
    wayfinderPage,
  }) => {
    await wayfinderPage.logout();
    await wayfinderPage.goto(appUrl);
    await wayfinderPage.clickSignInButton();
    await wayfinderPage.signInWithEnterpriseSso(company.handle);
    await expect(page.getByText('No identity provider has been set up for your organization')).toBeVisible({
      timeout: Timeouts.REDIRECT,
    });
  });
});
