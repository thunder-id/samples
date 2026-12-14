// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * b2b/wayfinder-enterprise-nextjs Page Object: the landing page's "Get started", the workspace shell
 * (src/components/WorkspaceShell.tsx), which gives an admin a sidebar of admin pages and a member the
 * booking page only, and the pages behind it: flight booking, the travel policy, Team and roles (the
 * SDK's user, group and role components) and Enterprise SSO. Also the account linking prompts of the
 * sample's sign-in flow on the Gate.
 */

import {randomBytes} from 'node:crypto';
import {type Locator, expect} from '@playwright/test';
import {Timeouts} from '../../../shared/constants/timeouts.ts';
import type {Company} from '../../../shared/pages/b2b-gate.page.ts';
import {EnterpriseSsoPage} from '../../../shared/pages/enterprise-sso.page.ts';

export const ADMIN_PAGES = ['Flight booking', 'Travel policy', 'Team and roles', 'Enterprise SSO'];

/** A person an admin adds to the company on Team and roles. */
export interface TeamMember {
  email: string;
  familyName: string;
  givenName: string;
  /** Unique to this person, and part of every name the app shows for them. */
  id: string;
  password: string;
  username: string;
}

export function newTeamMember(company: Company, givenName: string): TeamMember {
  const id = randomBytes(4).toString('hex');
  return {
    email: `${givenName.toLowerCase()}-${id}@example.com`,
    familyName: id,
    givenName,
    id,
    password: company.password,
    username: `${company.handle}-${givenName.toLowerCase()}-${id}`,
  };
}

export interface TravelPolicy {
  approvalMarginPercent: number;
  maxCabin: 'Economy' | 'Premium Economy' | 'Business' | 'First Class';
  maxPrice: number;
}

export class WayfinderPage extends EnterpriseSsoPage {
  async goto(url: string): Promise<void> {
    // Server-rendered: wait for hydration, or the first click is lost.
    await this.page.goto(url, {waitUntil: 'networkidle'});
  }

  async clickSignInButton(): Promise<void> {
    await this.page.getByRole('button', {name: 'Get started'}).first().click();
  }

  sidebarLink(label: string): Locator {
    return this.page.locator('aside').getByRole('link', {name: label});
  }

  /** Opens an admin page from the sidebar and waits for the header to name it. */
  async openAdminPage(label: string): Promise<void> {
    await this.sidebarLink(label).click();
    await expect(this.page.locator('.breadcrumb strong')).toHaveText(label, {timeout: Timeouts.REDIRECT});
  }

  async verifyAdminWorkspace(companyName: string): Promise<void> {
    await expect(this.sidebarLink('Flight booking')).toBeVisible({timeout: Timeouts.REDIRECT});
    await expect(this.page.getByText(companyName).first()).toBeVisible();
  }

  /** A member gets the booking page under a top bar that names the company, with no admin sidebar. */
  async verifyMemberWorkspace(companyName: string): Promise<void> {
    await expect(this.page.locator('.member-header')).toBeVisible({timeout: Timeouts.REDIRECT});
    await expect(this.page.locator('.member-header .company-tag')).toHaveText(companyName);
    await expect(this.page.locator('aside')).toHaveCount(0);
  }

  async logout(): Promise<void> {
    await this.page.getByRole('button', {exact: true, name: 'Sign out'}).click();
    // Sign-out ends the ThunderID session through the Gate, which then returns to the landing page.
    // Navigating before it is back cancels the sign-out.
    await this.verifyLoggedOut();
    await this.page.waitForLoadState('networkidle');
  }

  async verifyLoggedOut(): Promise<void> {
    await expect(this.page.getByRole('button', {name: 'Get started'}).first()).toBeVisible({
      timeout: Timeouts.REDIRECT,
    });
  }

  /**
   * On the Gate, links the identity provider's sign-in to the existing account with the same email,
   * by signing in to that account once.
   */
  async linkExistingAccount(username: string, password: string): Promise<void> {
    await expect(this.page.getByText('You already have a Wayfinder account')).toBeVisible({
      timeout: Timeouts.REDIRECT,
    });
    await this.page.getByRole('button', {name: 'Link my account'}).click();
    await expect(this.page.getByText('Sign in to link your account')).toBeVisible({
      timeout: Timeouts.ELEMENT_VISIBILITY,
    });
    await this.fillLoginForm(username, password);
    await this.page.getByRole('button', {name: 'Sign in and link'}).click();
  }

  // Team and roles

  private async openTeamTab(tab: 'Users' | 'Groups' | 'Roles'): Promise<void> {
    await this.page.getByRole('group', {name: 'Team'}).getByRole('button', {name: tab}).click();
  }

  /** The panel holding a control, so labels that repeat across panels (Name, Type) stay apart. */
  private panelWith(control: Locator): Locator {
    return this.page.locator('section.panel').filter({has: control});
  }

  /** A field of an SDK form by its label, which ends in an asterisk when the field is required. */
  private field(scope: Locator, label: string): Locator {
    return scope.getByLabel(new RegExp(`^${label} ?\\*?$`));
  }

  /**
   * In an SDK identity picker, chooses the user or group whose name contains `token`, submits, and
   * waits for the table it adds to (named by its caption) to list them.
   */
  private async pickIdentity(
    panel: Locator,
    type: 'User' | 'Group',
    token: string,
    submit: string,
    table: string,
  ): Promise<void> {
    await this.field(panel, 'Type').selectOption({label: type});
    const names = this.field(panel, 'Name');
    const option = names.locator('option', {hasText: token});
    await expect(option).toHaveCount(1, {timeout: Timeouts.ELEMENT_VISIBILITY});
    await names.selectOption((await option.getAttribute('value'))!);
    await panel.getByRole('button', {exact: true, name: submit}).click();
    // The first cell of the new row names them; the last holds the button that removes them.
    const added = panel
      .getByRole('table', {name: table})
      .getByRole('cell', {name: new RegExp(token)})
      .first();
    await expect(added).toBeVisible({timeout: Timeouts.ELEMENT_VISIBILITY});
  }

  /** On Team and roles, adds a user to the company and waits for the company's list to show them. */
  async addUser(member: TeamMember): Promise<void> {
    await this.openAdminPage('Team and roles');
    await this.openTeamTab('Users');
    const form = this.panelWith(this.page.getByRole('button', {exact: true, name: 'Create user'}));
    await form.getByLabel('User type').selectOption({label: 'Wayfinder User'});
    const fields: [string, string][] = [
      ['Username', member.username],
      ['Email', member.email],
      ['First name', member.givenName],
      ['Last name', member.familyName],
      ['Password', member.password],
    ];
    for (const [label, value] of fields) {
      await this.field(form, label).fill(value);
    }
    await form.getByRole('button', {exact: true, name: 'Create user'}).click();
    const people = this.panelWith(this.page.getByText('People in your company'));
    await expect(people.getByText(new RegExp(member.id)).first()).toBeVisible({timeout: Timeouts.REDIRECT});
  }

  /** On Team and roles, creates a group and adds a user to it. */
  async createGroupWith(groupName: string, member: TeamMember): Promise<void> {
    await this.openTeamTab('Groups');
    const form = this.panelWith(this.page.getByRole('button', {exact: true, name: 'Create group'}));
    await this.field(form, 'Name').fill(groupName);
    await form.getByRole('button', {exact: true, name: 'Create group'}).click();
    // The new group is selected, so its members show beside the list.
    const members = this.panelWith(this.page.getByRole('button', {exact: true, name: 'Add member'}));
    await expect(members).toBeVisible({timeout: Timeouts.REDIRECT});
    await this.pickIdentity(members, 'User', member.id, 'Add member', 'Members');
  }

  /** On Team and roles, gives a Wayfinder role to the user or group whose name contains `token`. */
  async assignRole(role: 'Wayfinder Admin' | 'Wayfinder Member', type: 'User' | 'Group', token: string): Promise<void> {
    await this.openTeamTab('Roles');
    const panel = this.panelWith(this.page.getByRole('heading', {exact: true, name: role}));
    await expect(panel.getByRole('button', {exact: true, name: 'Assign role'})).toBeVisible({
      timeout: Timeouts.REDIRECT,
    });
    await this.pickIdentity(panel, type, token, 'Assign role', role);
  }

  // Travel policy and flight booking

  /** On Travel policy, saves new booking limits. */
  async setTravelPolicy(policy: TravelPolicy): Promise<void> {
    await this.openAdminPage('Travel policy');
    await expect(this.page.getByRole('heading', {name: 'Booking limits'})).toBeVisible({
      timeout: Timeouts.REDIRECT,
    });
    await this.page.getByRole('radio', {exact: true, name: policy.maxCabin}).check();
    await this.page.getByLabel('Fare limit in USD').fill(String(policy.maxPrice));
    await this.page.getByLabel('Approval margin in percent').fill(String(policy.approvalMarginPercent));
    await this.page.getByRole('button', {name: 'Save policy'}).click();
    await expect(this.page.getByRole('status')).toContainText('Travel policy saved', {
      timeout: Timeouts.ELEMENT_VISIBILITY,
    });
  }

  /** On the booking page, lists the flights between two cities. */
  async searchFlights(from: string, to: string): Promise<void> {
    const origin = this.page.locator('.search-form select').nth(0);
    const destination = this.page.locator('.search-form select').nth(1);
    await expect(origin.locator('option', {hasText: from})).toHaveCount(1, {timeout: Timeouts.REDIRECT});
    await origin.selectOption(from);
    await destination.selectOption(to);
    await this.page.getByRole('button', {name: 'Search flights'}).click();
  }

  /** The search result for the flight with this fare (every fare in the sample is unique). */
  flightCard(price: number): Locator {
    const fare = this.page.locator('.price', {hasText: new RegExp(`^\\$${price}$`)});
    return this.page.locator('article.flight-card').filter({has: fare});
  }

  /** Books a listed flight and waits for the booking reference. */
  async bookFlight(price: number): Promise<void> {
    await this.flightCard(price).getByRole('button', {name: 'Book'}).click();
    await expect(this.page.getByRole('status')).toContainText('Reference', {timeout: Timeouts.ELEMENT_VISIBILITY});
  }
}
