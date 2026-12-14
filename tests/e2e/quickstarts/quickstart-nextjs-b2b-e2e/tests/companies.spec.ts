// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * quickstarts/quickstart-nextjs-b2b - company sign-up, the organization and roles in the token,
 * switching between companies, sign-out, and enterprise SSO through a company's own identity provider.
 * Every run registers new companies, since handles and usernames are unique; they stay on the server.
 * The switch runs on the app's server, which exchanges the session's device secret for the other
 * company's tokens.
 */

import {SampleApps, sampleAppUrl} from '../../../shared/apps.ts';
import {newCompany} from '../../../shared/pages/b2b-gate.page.ts';
import {
  createChildOrganizationUnit,
  createDefaultOuUser,
  shareUserWithUnits,
} from '../../../shared/utils/organization-units/index.ts';
import {expect, test} from '../fixtures.ts';

const appUrl = sampleAppUrl(SampleApps.NEXTJS_B2B);
const USER_TYPE = 'nextjs-b2b-user';

test.describe('quickstarts/quickstart-nextjs-b2b - Companies', () => {
  test('TC001: registering a company signs its first admin in to it', async ({b2bPage}) => {
    const company = newCompany('nextjs-b2b');
    await b2bPage.goto(appUrl);
    await b2bPage.clickSignInButton();
    await b2bPage.registerCompany(company, 'My account belongs to this company');

    await b2bPage.verifySignedInTo(company.name);
    expect(await b2bPage.claim('ouHandle')).toBe(company.handle);
    expect(await b2bPage.claim('ouName')).toBe(company.name);
    expect(await b2bPage.claim('roles')).toContain('Next.js B2B Admin');
    // The app names no resource, so `org` comes from the defaultResourceServer server config the
    // sample's import sets, which E2E_SKIP_SERVER_CONFIGS leaves out.
    if (process.env.E2E_SKIP_SERVER_CONFIGS !== 'true') {
      expect((await b2bPage.claim('scope')).split(' ')).toContain('org');
    }
  });

  test('TC002: an account in two companies switches between them without signing in again', async ({b2bPage}) => {
    // The Console's "Affiliations" setup from the sample's README, through the API: two companies
    // and an account in the Default organization unit shared into them. The README shares it into
    // every company; sharing into these two keeps both on the switcher's first page, however many
    // companies other runs left on the server.
    const alpha = newCompany('nextjs-b2b-alpha');
    const beta = newCompany('nextjs-b2b-beta');
    const alphaUnit = await createChildOrganizationUnit(alpha.handle, alpha.name);
    const betaUnit = await createChildOrganizationUnit(beta.handle, beta.name);
    const user = await createDefaultOuUser(USER_TYPE, {
      email: alpha.email,
      password: alpha.password,
      username: alpha.username,
    });
    await shareUserWithUnits(user.id, [alphaUnit.id, betaUnit.id]);

    await b2bPage.goto(appUrl);
    await b2bPage.clickSignInButton();
    await b2bPage.login(alpha.username, alpha.password);
    await b2bPage.chooseCompany(alpha.handle);
    await b2bPage.verifySignedInTo(alpha.name);
    expect(await b2bPage.claim('ouHandle')).toBe(alpha.handle);

    await b2bPage.switchTo(alpha.name, beta.name);
    await b2bPage.verifySignedInTo(beta.name);
    await b2bPage.verifyClaim('ouHandle', beta.handle);
  });

  test('TC003: signing out ends the session, so the next sign-in asks for credentials', async ({b2bPage}) => {
    const company = newCompany('nextjs-b2b');
    await b2bPage.goto(appUrl);
    await b2bPage.clickSignInButton();
    await b2bPage.registerCompany(company, 'My account belongs to this company');
    await b2bPage.verifySignedInTo(company.name);

    await b2bPage.logout();
    await b2bPage.verifyLoggedOut();

    // The flow's single sign-on session ended with the sign-out, so the Gate asks again.
    await b2bPage.clickSignInButton();
    await b2bPage.verifyLoginPageLoaded();
  });

  test('TC004: an employee signs in through the identity provider the company admin plugged in', async ({
    b2bPage,
    oidcProvider,
  }) => {
    // The app shows the Enterprise SSO section to a token with `org`, which comes from the
    // defaultResourceServer server config that E2E_SKIP_SERVER_CONFIGS leaves out.
    test.skip(process.env.E2E_SKIP_SERVER_CONFIGS === 'true', 'The admin token carries no org scope');
    const company = newCompany('nextjs-b2b-sso');
    const connectionName = `${company.handle} SSO`;
    const employeeEmail = `employee-${company.handle}@example.com`;

    await test.step('the admin adds the identity provider and selects it for the company', async () => {
      await b2bPage.goto(appUrl);
      await b2bPage.clickSignInButton();
      await b2bPage.registerCompany(company, 'My account belongs to this company');
      await b2bPage.verifySignedInTo(company.name);

      await b2bPage.addEnterpriseConnection({...oidcProvider, name: connectionName});
      await b2bPage.useEnterpriseConnection(connectionName);
      await b2bPage.logout();
      await b2bPage.verifyLoggedOut();
    });

    await test.step('a first-time employee signs in through it and joins the company as a member', async () => {
      await b2bPage.clickSignInButton();
      await b2bPage.signInWithEnterpriseSso(company.handle);
      await b2bPage.signInAtIdentityProvider(employeeEmail);

      await b2bPage.verifySignedInTo(company.name);
      expect(await b2bPage.claim('ouHandle')).toBe(company.handle);
      const roles = await b2bPage.claim('roles');
      expect(roles).toContain('Next.js B2B Member');
      expect(roles).not.toContain('Next.js B2B Admin');
    });
  });
});
