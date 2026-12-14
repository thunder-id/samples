// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

/**
 * The Enterprise SSO section the B2B samples give a company admin (quickstart-react-b2b,
 * quickstart-nextjs-b2b and wayfinder-enterprise-nextjs): the SDK's `FlowVariablesForm`, which picks
 * the company's identity provider for the sign-in flow's `enterpriseIdp` variable, and the sample's
 * own form that adds an OpenID Connect connection. All three carry the same labels.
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

export class EnterpriseSsoPage extends B2BGatePage {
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
}
