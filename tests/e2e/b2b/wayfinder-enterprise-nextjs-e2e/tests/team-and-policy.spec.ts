// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * b2b/wayfinder-enterprise-nextjs - what a company admin sets up for the team: people, groups and
 * roles on Team and roles (the SDK's components, through the app's company-scoped management proxy),
 * and the travel policy that decides what members can book. Every run registers a new company and its
 * users; they stay on the server.
 *
 * Needs the sample's defaultResourceServer server config (its tokens carry the Wayfinder
 * permissions only through it), so it cannot run with E2E_SKIP_SERVER_CONFIGS=true.
 */

import {SampleApps, sampleAppUrl} from '../../../shared/apps.ts';
import {type Company, newCompany} from '../../../shared/pages/b2b-gate.page.ts';
import {expect, test} from '../fixtures.ts';
import {newTeamMember} from '../pages/wayfinder.page.ts';

const appUrl = sampleAppUrl(SampleApps.WAYFINDER_ENTERPRISE_NEXTJS);

test.describe('b2b/wayfinder-enterprise-nextjs - Team and travel policy', () => {
  let company: Company;

  test.beforeEach(async ({wayfinderPage}) => {
    company = newCompany('wayfinder');
    await wayfinderPage.goto(appUrl);
    await wayfinderPage.clickSignInButton();
    await wayfinderPage.registerCompany(company);
    await wayfinderPage.verifyAdminWorkspace(company.name);
  });

  test('TC001: a user the admin adds to a group with the member role signs in and searches flights', async ({
    wayfinderPage,
  }) => {
    const member = newTeamMember(company, 'Avery');
    const group = `Travelers ${member.id}`;

    await test.step('the admin adds the user, puts them in a group and gives the group the member role', async () => {
      await wayfinderPage.addUser(member);
      await wayfinderPage.createGroupWith(group, member);
      await wayfinderPage.assignRole('Wayfinder Member', 'Group', group);
      await wayfinderPage.logout();
    });

    await test.step('the user signs in to the member workspace and the booking page lists flights', async () => {
      await wayfinderPage.goto(appUrl);
      await wayfinderPage.clickSignInButton();
      await wayfinderPage.login(member.username, member.password);
      await wayfinderPage.verifyMemberWorkspace(company.name);
      // The booking scopes come only from the role the group holds: without it the flights do not load.
      await wayfinderPage.searchFlights('Colombo', 'Singapore');
      await expect(wayfinderPage.flightCard(268)).toBeVisible();
    });
  });

  test('TC002: the travel policy decides what a member can book, in the app and in its booking API', async ({
    page,
    wayfinderPage,
  }) => {
    const member = newTeamMember(company, 'Jordan');

    await test.step('the admin sets a stricter policy and gives a new user the member role', async () => {
      await wayfinderPage.setTravelPolicy({approvalMarginPercent: 10, maxCabin: 'Economy', maxPrice: 300});
      await wayfinderPage.addUser(member);
      await wayfinderPage.assignRole('Wayfinder Member', 'User', member.id);
      await wayfinderPage.logout();
    });

    await test.step('the member sees each flight labelled by the policy and books within it', async () => {
      await wayfinderPage.goto(appUrl);
      await wayfinderPage.clickSignInButton();
      await wayfinderPage.login(member.username, member.password);
      await wayfinderPage.verifyMemberWorkspace(company.name);
      await expect(page.getByRole('region', {name: 'Travel policy'})).toContainText('Fares up to $300');

      // The default policy ($500, 20%) would put $312 in policy and the $548 Premium Economy fare
      // within approval. This one allows Economy to $300, and 10% over with approval.
      await wayfinderPage.searchFlights('Colombo', 'Singapore');
      const status = (price: number) => wayfinderPage.flightCard(price).locator('.flight-route .badge');
      await expect(status(268)).toHaveText('In policy');
      await expect(status(312)).toHaveText('Needs approval');
      await expect(status(548)).toHaveText('Out of policy');
      await expect(wayfinderPage.flightCard(548).getByRole('button', {name: 'Book'})).toBeDisabled();

      await wayfinderPage.bookFlight(312);
      await expect(page.locator('table')).toContainText('Colombo → Singapore, Lanka Air');
    });

    await test.step('the booking API refuses the out-of-policy flight when the page is bypassed', async () => {
      // The browser context's request client carries the member's session cookie.
      const response = await page.request.post(`${appUrl}/api/bookings`, {data: {flightId: 'WF103', travelers: 1}});
      expect(response.status()).toBe(403);
      expect((await response.json()).error).toContain('outside your company’s travel policy');
    });
  });
});
