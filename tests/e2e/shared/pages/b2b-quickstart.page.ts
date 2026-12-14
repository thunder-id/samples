// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * B2B Quickstart Page Object, for quickstarts/quickstart-react-b2b and quickstarts/quickstart-nextjs-b2b,
 * which render the same page: the hero's sign-in, the workspace that names the company the session
 * signed in to, the access token claims it lists, the admin's Enterprise SSO section
 * (shared/pages/enterprise-sso.page.ts), and the header's `OrganizationUnitSwitcher`.
 */

import {type Locator, expect} from '@playwright/test';
import {Timeouts} from '../constants/timeouts.ts';
import {EnterpriseSsoPage} from './enterprise-sso.page.ts';

export class B2BQuickstartPage extends EnterpriseSsoPage {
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
