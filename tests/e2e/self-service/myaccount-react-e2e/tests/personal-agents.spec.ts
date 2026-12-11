// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * self-service/myaccount-react - managing personal agents on the Account page's Agents tab. Signs in
 * as the shared test user (shared/apps.ts), and gives that user a personal agent of its own for each
 * test, through the admin API, since the app does not create them.
 *
 * Skipped against a server without the personal agent self-service API (`/users/me/agents`), such
 * as ThunderID 1.1.1.
 */

import {SampleApps, sampleAppUrl, testUser} from '../../../shared/apps.ts';
import {createPersonalAgent, deleteAgent, supportsPersonalAgents} from '../../../shared/utils/agents-api/index.ts';
import {expect, test} from '../fixtures.ts';

const appUrl = sampleAppUrl(SampleApps.MYACCOUNT_REACT);

// The tests share one owner, and Suspend all would reach another test's agent.
test.describe.configure({mode: 'serial'});

test.describe('self-service/myaccount-react - Personal agents', () => {
  let agentId: string | undefined;
  let agentName: string;

  test.beforeAll(async () => {
    test.skip(!(await supportsPersonalAgents()), 'The server has no personal agent self-service API');
  });

  test.beforeEach(async ({myAccountPage}) => {
    const {password, username} = testUser();
    agentName = `E2E agent ${Date.now()}`;
    agentId = (await createPersonalAgent(username, agentName)).id;

    await myAccountPage.goto(appUrl);
    await myAccountPage.verifyHomePageLoaded();
    await myAccountPage.clickSignInButton();
    await myAccountPage.verifyLoginPageLoaded();
    await myAccountPage.login(username, password);
    await myAccountPage.verifyLoggedIn();
  });

  test.afterEach(async () => {
    if (agentId) {
      await deleteAgent(agentId);
      agentId = undefined;
    }
  });

  test('TC001: the Agents tab lists the user personal agent, which can be suspended and unsuspended', async ({
    myAccountPage,
  }) => {
    await myAccountPage.openAgentsTab();
    await expect(myAccountPage.agentRow(agentName)).toContainText('Active');

    await myAccountPage.openAgent(agentName);
    await myAccountPage.confirmAction('Suspend');
    await myAccountPage.verifyAgentStatus('Suspended');

    await myAccountPage.clickAction('Unsuspend');
    await myAccountPage.verifyAgentStatus('Active');

    await myAccountPage.backToAgents();
    await expect(myAccountPage.agentRow(agentName)).toContainText('Active');
  });

  test('TC002: a personal agent deleted from its details leaves the list', async ({myAccountPage}) => {
    await myAccountPage.openAgentsTab();
    await myAccountPage.openAgent(agentName);

    await myAccountPage.confirmAction('Delete agent');
    await myAccountPage.verifyAgentsList();
    await expect(myAccountPage.agentRow(agentName)).toHaveCount(0);
  });
});
