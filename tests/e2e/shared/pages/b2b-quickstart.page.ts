// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * B2B Quickstart Page Object, for quickstarts/quickstart-react-b2b and quickstarts/quickstart-nextjs-b2b,
 * which render the same page: the hero's sign-in, the workspace that names the company the session
 * signed in to, the access token claims it lists, the admin's Enterprise SSO section, and the
 * header's `OrganizationUnitSwitcher`.
 */

import {type Locator, type Response, expect} from '@playwright/test';
import {Timeouts} from '../constants/timeouts.ts';
import {B2BGatePage} from './b2b-gate.page.ts';

/** An OpenID Connect connection, as the Enterprise SSO section's form asks for it. */
export interface EnterpriseConnection {
  authorizationEndpoint: string;
  clientId: string;
  clientSecret: string;
  issuer: string;
  jwksEndpoint: string;
  name: string;
  tokenEndpoint: string;
  userInfoEndpoint: string;
}

/**
 * The response that saves the company's flow variables: the React SDK's PUT to ThunderID, or the
 * server action the Next.js SDK sends that PUT through.
 */
function isFlowVariablesSave(response: Response): boolean {
  const request = response.request();
  if (request.method() === 'PUT') return /\/flows\/[^/]+\/variables$/.test(new URL(response.url()).pathname);
  const body = request.postData() ?? '';
  return (
    request.method() === 'POST' &&
    'next-action' in request.headers() &&
    body.includes('"PUT"') &&
    body.includes('/variables')
  );
}

export class B2BQuickstartPage extends B2BGatePage {
  async goto(url: string): Promise<void> {
    // The Next.js sample renders on the server: wait for hydration, or the first click is lost.
    await this.page.goto(url, {waitUntil: 'networkidle'});
  }

  async clickSignInButton(): Promise<void> {
    await this.page.getByRole('button', {name: 'Sign in or register a company'}).click();
  }

  async verifySignedInTo(companyName: string): Promise<void> {
    await expect(this.page.getByText(`Signed in to ${companyName}`)).toBeVisible({timeout: Timeouts.REDIRECT});
  }

  /** The value of one claim in the "Access token" section. */
  async claim(name: string): Promise<string> {
    const value = this.claimValue(name);
    await value.waitFor({state: 'visible', timeout: Timeouts.ELEMENT_VISIBILITY});
    return (await value.innerText()).trim();
  }

  /**
   * Waits for one claim to show the value. After a switch the header changes at once, while the
   * "Access token" section shows the new token a moment later.
   */
  async verifyClaim(name: string, value: string): Promise<void> {
    await expect(this.claimValue(name)).toHaveText(value, {timeout: Timeouts.ELEMENT_VISIBILITY});
  }

  /** Switches the session to another company with the nav's organization unit switcher. */
  async switchTo(currentName: string, targetName: string): Promise<void> {
    await this.page.locator('nav, header').getByRole('button', {name: currentName}).first().click();
    await this.page
      .getByRole('menuitem', {name: targetName})
      .or(this.page.getByRole('option', {name: targetName}))
      .or(this.page.getByRole('button', {name: targetName}))
      .first()
      .click();
  }

  private claimValue(name: string): Locator {
    return this.page
      .locator('dl.claims dt', {hasText: new RegExp(`^${name}$`)})
      .locator('xpath=following-sibling::dd[1]');
  }

  private enterpriseIdpSelect(): Locator {
    return this.page.getByLabel('Enterprise identity provider');
  }

  /** In the Enterprise SSO section, adds an OpenID Connect connection owned by the company. */
  async addEnterpriseConnection(connection: EnterpriseConnection): Promise<void> {
    await this.page.getByRole('button', {name: 'Create a connection'}).click();
    const fields: [string, string][] = [
      ['Name', connection.name],
      ['Client ID', connection.clientId],
      ['Client secret', connection.clientSecret],
      ['Authorization endpoint', connection.authorizationEndpoint],
      ['Token endpoint', connection.tokenEndpoint],
      ['User info endpoint', connection.userInfoEndpoint],
      ['JWKS endpoint', connection.jwksEndpoint],
      ['Issuer', connection.issuer],
    ];
    for (const [label, value] of fields) {
      await this.page.getByLabel(label, {exact: true}).fill(value);
    }
    await this.page.getByRole('button', {name: 'Add identity provider'}).click();
    await expect(this.enterpriseIdpSelect()).toBeVisible({timeout: Timeouts.ELEMENT_VISIBILITY});
  }

  /**
   * Selects the connection as the company's enterprise identity provider and saves it. Waits for the
   * save, then reloads the page to confirm the company keeps the selection.
   */
  async useEnterpriseConnection(name: string): Promise<void> {
    await this.enterpriseIdpSelect().selectOption({label: name});
    const saved = this.page.waitForResponse(isFlowVariablesSave, {timeout: Timeouts.DEFAULT_ACTION});
    await this.page.getByRole('button', {name: 'Save changes'}).click();
    expect((await saved).ok()).toBe(true);

    await this.page.reload({waitUntil: 'networkidle'});
    await expect(this.enterpriseIdpSelect().locator('option:checked')).toHaveText(name, {
      timeout: Timeouts.REDIRECT,
    });
  }

  async logout(): Promise<void> {
    const signOut = this.page.locator('nav, header').getByRole('button', {exact: true, name: 'Sign out'});
    await signOut.click();
    // The app keeps its button, disabled, while it signs out; wait until it is gone so it is not
    // taken for the Gate's confirmation.
    await signOut.waitFor({state: 'detached', timeout: Timeouts.REDIRECT});
    await this.confirmSignOutIfPrompted();
  }

  async verifyLoggedOut(): Promise<void> {
    await expect(this.page.getByRole('button', {name: 'Sign in or register a company'})).toBeVisible({
      timeout: Timeouts.REDIRECT,
    });
  }
}
