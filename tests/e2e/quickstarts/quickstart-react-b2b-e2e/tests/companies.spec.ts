// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * quickstarts/quickstart-react-b2b - company sign-up with either kind of account, the organization
 * and roles in the token, switching between companies, sign-out, and enterprise SSO through a
 * company's own identity provider. Every run registers new companies, since handles and usernames
 * are unique; they stay on the server.
 */

import {SampleApps, sampleAppUrl} from '../../../shared/apps.ts';
import {Timeouts} from '../../../shared/constants/timeouts.ts';
import {newCompany} from '../../../shared/pages/b2b-gate.page.ts';
import {
  DEFAULT_OU_ID,
  createChildOrganizationUnit,
  createDefaultOuUser,
  shareUserWithUnits,
} from '../../../shared/utils/organization-units/index.ts';
import {revokeUserSessions} from '../../../shared/utils/sessions-api/index.ts';
import {findUserByUsername} from '../../../shared/utils/users-api/index.ts';
import {expect, test} from '../fixtures.ts';

const appUrl = sampleAppUrl(SampleApps.REACT_B2B);
const USER_TYPE = 'react-b2b-user';

/**
 * The Console's "Affiliations" setup from the sample's README, through the API: two companies and
 * an account in the Default organization unit shared into them, with no role in either. The README
 * shares it into every company; sharing into these two keeps both on the switcher's first page,
 * however many companies other runs left on the server.
 */
async function accountInTwoCompanies(prefix: string) {
  const alpha = newCompany(`${prefix}-alpha`);
  const beta = newCompany(`${prefix}-beta`);
  const alphaUnit = await createChildOrganizationUnit(alpha.handle, alpha.name);
  const betaUnit = await createChildOrganizationUnit(beta.handle, beta.name);
  const user = await createDefaultOuUser(USER_TYPE, {
    email: alpha.email,
    password: alpha.password,
    username: alpha.username,
  });
  await shareUserWithUnits(user.id, [alphaUnit.id, betaUnit.id]);
  return {alpha, beta, betaUnit, user};
}

test.describe('quickstarts/quickstart-react-b2b - Companies', () => {
  test('TC001: registering a company signs its first admin in to it', async ({b2bPage}) => {
    const company = newCompany('react-b2b');
    await b2bPage.goto(appUrl);
    await b2bPage.clickSignInButton();
    await b2bPage.registerCompany(company, 'My account belongs to this company');

    await b2bPage.verifySignedInTo(company.name);
    expect(await b2bPage.claim('ouHandle')).toBe(company.handle);
    expect(await b2bPage.claim('ouName')).toBe(company.name);
    expect(await b2bPage.claim('roles')).toContain('React B2B Admin');
    expect((await b2bPage.claim('scope')).split(' ')).toContain('org');
  });

  test('TC002: an account in two companies switches between them without signing in again', async ({b2bPage, page}) => {
    const {alpha, beta} = await accountInTwoCompanies('react-b2b');

    await b2bPage.goto(appUrl);
    await b2bPage.clickSignInButton();
    await b2bPage.login(alpha.username, alpha.password);
    await b2bPage.chooseCompany(alpha.handle);
    await b2bPage.verifySignedInTo(alpha.name);
    expect(await b2bPage.claim('ouHandle')).toBe(alpha.handle);

    // The account holds no role in these companies, so its token carries no roles and no `org`, and
    // the app does not show it the Enterprise SSO section.
    expect(await b2bPage.claim('roles')).toBe('none');
    expect((await b2bPage.claim('scope')).split(' ')).not.toContain('org');
    await expect(page.locator('.section-label', {hasText: 'Enterprise SSO'})).toHaveCount(0);

    await b2bPage.switchTo(alpha.name, beta.name);
    await b2bPage.verifySignedInTo(beta.name);
    await b2bPage.verifyClaim('ouHandle', beta.handle);
  });

  test('TC003: signing out ends the session, so the next sign-in asks for credentials', async ({b2bPage}) => {
    const company = newCompany('react-b2b');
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
    const company = newCompany('react-b2b-sso');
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
      expect(roles).toContain('React B2B Member');
      expect(roles).not.toContain('React B2B Admin');
    });
  });

  test('TC005: registering with a shared account keeps it in the platform and makes it the admin of the new company', async ({
    b2bPage,
  }) => {
    const company = newCompany('react-b2b-shared');
    await b2bPage.goto(appUrl);
    await b2bPage.clickSignInButton();
    await b2bPage.registerCompany(company, 'I work with several companies');

    await b2bPage.verifySignedInTo(company.name);
    expect(await b2bPage.claim('ouHandle')).toBe(company.handle);
    expect(await b2bPage.claim('roles')).toContain('React B2B Admin');
    expect((await b2bPage.claim('scope')).split(' ')).toContain('org');

    // A company account lives in the company. A shared one lives in the Default organization unit
    // and is shared into the company, where it holds the role.
    const user = await findUserByUsername(company.username);
    expect(user?.ouId).toBe(DEFAULT_OU_ID);
  });

  test('TC006: the identity provider one company plugs in does not apply to another company', async ({
    b2bPage,
    oidcProvider,
    page,
  }) => {
    const company = newCompany('react-b2b-sso-own');
    const other = newCompany('react-b2b-sso-other');

    await test.step('the admin of one company adds an identity provider and selects it', async () => {
      await b2bPage.goto(appUrl);
      await b2bPage.clickSignInButton();
      await b2bPage.registerCompany(company, 'My account belongs to this company');
      await b2bPage.verifySignedInTo(company.name);

      const connectionName = `${company.handle} SSO`;
      await b2bPage.addEnterpriseConnection({...oidcProvider, name: connectionName});
      await b2bPage.useEnterpriseConnection(connectionName);
      await b2bPage.logout();
      await b2bPage.verifyLoggedOut();
    });

    await test.step('enterprise SSO for another company finds no identity provider', async () => {
      await createChildOrganizationUnit(other.handle, other.name);
      await b2bPage.clickSignInButton();
      await b2bPage.signInWithEnterpriseSso(other.handle);
      await expect(page.getByText('No identity provider has been set up for your organization')).toBeVisible({
        timeout: Timeouts.REDIRECT,
      });
    });

    await test.step('enterprise SSO for the first company still reaches its identity provider', async () => {
      await b2bPage.goto(appUrl);
      await b2bPage.clickSignInButton();
      await b2bPage.signInWithEnterpriseSso(company.handle);
      await expect(page.getByRole('heading', {name: 'E2E identity provider'})).toBeVisible({
        timeout: Timeouts.REDIRECT,
      });
    });
  });

  test('TC007: after an administrator revokes the sessions, a switch sends the account to sign in to the other company', async ({
    b2bPage,
    page,
  }) => {
    const {alpha, beta, betaUnit, user} = await accountInTwoCompanies('react-b2b-revoked');

    await b2bPage.goto(appUrl);
    await b2bPage.clickSignInButton();
    await b2bPage.login(alpha.username, alpha.password);
    await b2bPage.chooseCompany(alpha.handle);
    await b2bPage.verifySignedInTo(alpha.name);

    // Revoking ends the single sign-on session the device secret carries, so ThunderID refuses the
    // exchange. The app keeps the tokens it holds, so it still shows the user.
    await revokeUserSessions(user.id);

    const signIn = page.waitForRequest((request) =>
      new URL(request.url()).pathname.endsWith(`/ou/${betaUnit.id}/oauth2/authorize`),
    );
    await b2bPage.switchTo(alpha.name, beta.name);
    await signIn;

    // With the session gone, the company's sign-in asks for the password again.
    await b2bPage.verifyLoginPageLoaded();
    await b2bPage.login(alpha.username, alpha.password);
    await b2bPage.verifySignedInTo(beta.name);
    await b2bPage.verifyClaim('ouHandle', beta.handle);
  });
});
