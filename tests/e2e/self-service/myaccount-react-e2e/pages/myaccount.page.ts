// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * self-service/myaccount-react Page Object. The account page has the same Home, Personal info and
 * Security tabs as the quickstarts' Account page, so the shared page object drives it. What
 * differs: the sign-in button is the SDK's default `SignInButton`, the dropdown's profile action
 * is labelled "Account", a signed-in user lands on /account straight away, and an Agents tab lists
 * the user's personal agents.
 */

import {type Locator, expect} from '@playwright/test';
import {Timeouts} from '../../../shared/constants/timeouts.ts';
import {ThunderIDAccountPageSamplePage} from '../../../shared/pages/thunderid-web-sample.page.ts';

export class MyAccountPage extends ThunderIDAccountPageSamplePage {
  protected manageAccountLabel: string | RegExp = /^Account$/;

  protected signInButton(): Locator {
    return this.page.getByRole('button', {name: /^sign in$/i}).first();
  }

  async goto(url: string): Promise<void> {
    await this.page.goto(url, {waitUntil: 'load'});
  }

  /** The greeting on the account page's Home tab, which a signed-in user lands on. */
  async verifyAccountHome(): Promise<void> {
    await expect(this.page).toHaveURL(/\/account/, {timeout: Timeouts.REDIRECT});
    await expect(this.page.getByRole('heading', {level: 2, name: /^Hi, /})).toBeVisible({
      timeout: Timeouts.ELEMENT_VISIBILITY,
    });
  }

  /** Opens the Account page and switches to its Agents tab, which lists the user's personal agents. */
  async openAgentsTab(): Promise<void> {
    await this.openManageAccount();

    const sidebar = this.page.getByRole('navigation');
    await sidebar.getByRole('button', {name: 'Agents'}).click();
    await expect(this.page.getByRole('heading', {name: 'Agents', level: 2})).toBeVisible({
      timeout: Timeouts.ELEMENT_VISIBILITY,
    });
  }

  /** The row of a personal agent in the Agents tab's list. */
  agentRow(name: string): Locator {
    return this.page.getByRole('row').filter({hasText: name});
  }

  /** Opens a personal agent from the Agents tab's list. Its details show its name as the heading. */
  async openAgent(name: string): Promise<void> {
    await this.agentRow(name).getByText(name, {exact: true}).click();
    await expect(this.page.getByRole('heading', {name, level: 2})).toBeVisible({
      timeout: Timeouts.ELEMENT_VISIBILITY,
    });
  }

  /** Clicks an action on the open agent that takes effect at once, such as Unsuspend. */
  async clickAction(action: string): Promise<void> {
    await this.page.getByRole('button', {name: action, exact: true}).click();
  }

  /** Clicks an action that asks for confirmation, such as Suspend, then confirms it. */
  async confirmAction(action: string): Promise<void> {
    await this.page.getByRole('button', {name: action, exact: true}).click();
    await this.page.getByRole('button', {name: 'Confirm', exact: true}).click();
  }

  /** Waits for an access status, such as Active or Suspended, on the open agent. */
  async verifyAgentStatus(status: string): Promise<void> {
    await expect(this.page.getByText(status, {exact: true}).first()).toBeVisible({
      timeout: Timeouts.ELEMENT_VISIBILITY,
    });
  }

  /** Goes back from an agent's details to the list. */
  async backToAgents(): Promise<void> {
    await this.page.getByRole('button', {name: 'All agents'}).click();
    await this.verifyAgentsList();
  }

  /** Waits for the Agents tab's list, rather than an agent's details. */
  async verifyAgentsList(): Promise<void> {
    await expect(this.page.getByRole('heading', {name: 'Agents', level: 2})).toBeVisible({
      timeout: Timeouts.ELEMENT_VISIBILITY,
    });
  }
}
