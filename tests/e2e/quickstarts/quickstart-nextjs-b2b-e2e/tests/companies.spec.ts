// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * quickstarts/quickstart-nextjs-b2b - company sign-up with either kind of account, the organization
 * and roles in the token, switching between companies, sign-out, and enterprise SSO through a
 * company's own identity provider. Every run registers new companies, since handles and usernames
 * are unique; they stay on the server. The switch runs on the app's server, which exchanges the
 * session's device secret for the other company's tokens.
 */

import {SampleApps, sampleAppUrl} from '../../../shared/apps.ts';
import {Timeouts} from '../../../shared/constants/timeouts.ts';
import {newCompany} from '../../../shared/pages/b2b-gate.page.ts';
import {findJwtsOfType} from '../../../shared/utils/jwt/index.ts';
import {
  DEFAULT_OU_ID,
  createChildOrganizationUnit,
  createDefaultOuUser,
  shareUserWithUnits,
} from '../../../shared/utils/organization-units/index.ts';
import {revokeUserSessions} from '../../../shared/utils/sessions-api/index.ts';
import {findUserByUsername} from '../../../shared/utils/users-api/index.ts';
import {expect, test} from '../fixtures.ts';

const appUrl = sampleAppUrl(SampleApps.NEXTJS_B2B);
const USER_TYPE = 'nextjs-b2b-user';
/** The `typ` ThunderID gives a device secret. */
const DEVICE_SECRET_TYPE = 'sso-session+jwt';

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

  test('TC002: an account in two companies switches between them without signing in again', async ({b2bPage, page}) => {
    const {alpha, beta} = await accountInTwoCompanies('nextjs-b2b');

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

  test('TC005: registering with a shared account keeps it in the platform and makes it the admin of the new company', async ({
    b2bPage,
  }) => {
    const company = newCompany('nextjs-b2b-shared');
    await b2bPage.goto(appUrl);
    await b2bPage.clickSignInButton();
    await b2bPage.registerCompany(company, 'I work with several companies');

    await b2bPage.verifySignedInTo(company.name);
    expect(await b2bPage.claim('ouHandle')).toBe(company.handle);
    expect(await b2bPage.claim('roles')).toContain('Next.js B2B Admin');
    // The app names no resource, so `org` comes from the defaultResourceServer server config the
    // sample's import sets, which E2E_SKIP_SERVER_CONFIGS leaves out.
    if (process.env.E2E_SKIP_SERVER_CONFIGS !== 'true') {
      expect((await b2bPage.claim('scope')).split(' ')).toContain('org');
    }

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
    // The app shows the Enterprise SSO section to a token with `org`, which comes from the
    // defaultResourceServer server config that E2E_SKIP_SERVER_CONFIGS leaves out.
    test.skip(process.env.E2E_SKIP_SERVER_CONFIGS === 'true', 'The admin token carries no org scope');
    const company = newCompany('nextjs-b2b-sso-own');
    const other = newCompany('nextjs-b2b-sso-other');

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
    const {alpha, beta, betaUnit, user} = await accountInTwoCompanies('nextjs-b2b-revoked');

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

  test('TC008: the device secret stays on the app server, so the browser never receives it', async ({
    b2bPage,
    context,
    page,
  }) => {
    // What the browser can read: every request and finished response on the app's origin, the app's
    // storage and its cookies. The session cookie is sealed with the app's secret. The dev server's
    // hot reload stream never finishes, so it is left out.
    const appOrigin = new URL(appUrl).origin;
    const traffic: Promise<string>[] = [];
    const tokenCalls: string[] = [];
    const companySignIns: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.origin === appOrigin) traffic.push(Promise.resolve(request.postData() ?? ''));
      if (url.pathname.endsWith('/oauth2/token')) tokenCalls.push(request.url());
      if (/\/ou\/[^/]+\/oauth2\/authorize$/.test(url.pathname)) companySignIns.push(request.url());
    });
    page.on('requestfinished', (request) => {
      if (new URL(request.url()).origin !== appOrigin) return;
      traffic.push(
        request
          .response()
          .then((response) => response?.text() ?? '')
          .catch(() => ''),
      );
    });

    const {alpha, beta} = await accountInTwoCompanies('nextjs-b2b-secret');
    await b2bPage.goto(appUrl);
    await b2bPage.clickSignInButton();
    await b2bPage.login(alpha.username, alpha.password);
    await b2bPage.chooseCompany(alpha.handle);
    await b2bPage.verifySignedInTo(alpha.name);
    await b2bPage.switchTo(alpha.name, beta.name);
    await b2bPage.verifySignedInTo(beta.name);
    await b2bPage.verifyClaim('ouHandle', beta.handle);

    // The switch used a device secret: it went through no company sign-in, and the browser called no
    // token endpoint, so the app's server made the exchange.
    expect(companySignIns).toEqual([]);
    expect(tokenCalls).toEqual([]);

    const storage = await page.evaluate(() => JSON.stringify([{...localStorage}, {...sessionStorage}]));
    const cookies = (await context.cookies(appUrl)).map((cookie) => cookie.value).join(' ');
    const seen = [...(await Promise.all(traffic)), storage, cookies].join(' ');
    expect(findJwtsOfType(seen, DEVICE_SECRET_TYPE)).toEqual([]);
  });
});
