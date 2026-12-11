<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { computed, nextTick, ref } from 'vue';
import { RouterLink } from 'vue-router';
import {
  AgentQueryKeys, PERSONAL_AGENT_KIND, PersonalAgentDetails, PersonalAgentList, getMeAgents, useResourceMutation,
  useResourceQuery, useThunderID,
} from '@thunderid/vue';
import { startRegistration, submitRegistration } from '../api.js';
import { config } from '../config.js';
import { registeredMessage, tryItMessage } from '../guide.js';
import { notifyError } from '../toasts.js';
import CopyableMessage from './CopyableMessage.vue';

const props = defineProps({
  session: { type: Object, required: true },
  user: { type: Object, required: true },
});

// The owner's personal agents are shown and managed by the ThunderID SDK's components, which call ThunderID's
// self-service API (/users/me/agents) with the customer's token. Choosing one in the list opens its details,
// where the owner suspends, resumes, edits or deletes it.
const selectedId = ref(null);

// The components' text, in the portal's words: the owner's agents are their assistants.
const preferences = {
  i18n: {
    bundles: {
      'en-US': {
        translations: {
          'user.agents.details.client_id': 'Client ID',
          'user.agents.list.empty': 'You have no assistants yet.',
          'user.agents.list.error': 'Your assistants could not be loaded.',
          'user.agents.suspend_all.confirm': 'Suspend all your assistants? Their tokens are revoked at once. You can resume them one by one.',
          'user.agents.suspend_all.done': 'Assistants suspended: {count}',
          'user.agents.details.error': 'This assistant could not be loaded.',
          'user.agents.suspension.owner': 'You suspended this assistant.',
          'user.agents.suspension.organization': 'The shop suspended this assistant. It stays suspended until an administrator lifts it.',
          'user.agents.suspension.cascade': 'This assistant stays suspended while your account is suspended.',
          'user.agents.suspend.confirm': 'Suspend {name}? Its tokens are revoked, so it is signed out of the shop at once. You can resume it later.',
          'user.agents.unsuspend.action': 'Resume',
          'user.agents.action.error': 'That did not work. Please try again.',
          'user.agents.edit.title': 'Edit assistant',
          'user.agents.delete.action': 'Delete assistant',
          'user.agents.delete.confirm': 'Delete {name}? This removes the assistant and its credentials permanently. It cannot be undone.',
        },
      },
    },
  },
};

// Whether the owner has any assistant, which folds the connect card away. The SDK caches its queries by key,
// so this one, and the list, are read again when anything under ME_AGENTS changes.
const { baseUrl, instanceId } = useThunderID();
const probe = useResourceQuery(
  () => [AgentQueryKeys.ME_AGENTS, { probe: true }],
  () => getMeAgents({ baseUrl, instanceId, kind: PERSONAL_AGENT_KIND, limit: 1 }),
);
const loaded = computed(() => Boolean(probe.data.value) || Boolean(probe.error.value));
const hasAgents = computed(() => (probe.data.value?.totalResults ?? 0) > 0);
// Reads the owner's agents again, after a registration or when the owner asks.
const reload = useResourceMutation(async () => {}, () => [[AgentQueryKeys.ME_AGENTS]]);
const refreshAgents = () => reload.mutate(undefined);

const step = ref(null);
const values = ref({});
const busy = ref(false);
// What the registration flow asks the owner to correct, shown in the form. Other failures are notifications.
const formError = ref('');
const registered = ref(null);
const copied = ref('');
const signInStep = computed(() => step.value?.inputs.some((input) => input.identifier === 'password'));

// The portal fills in nothing about the agent. If the flow signs the owner in again before it creates the
// agent, the username starts as theirs.
const defaults = computed(() => ({ username: props.user.username }));
// Where the shop's assistant toolkit takes the owner back to after they sign in.
const toolkitUrl = `http://localhost:${config.agentPort}`;

// Once the owner has agents, connecting another assistant folds away to one line. It shows only once the
// list has loaded, so the page does not jump.
const connectOpen = ref(false);

// showResult brings the result card into view once a registration finishes.
const resultCard = ref(null);
function showResult() {
  nextTick(() => resultCard.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}

// Short fields that share a row in the registration form.
const HALF_WIDTH = ['modelProvider'];

// label turns an input identifier into a label: modelProvider -> Model provider.
function label(identifier) {
  const words = identifier.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return { 'redirect uris': 'Redirect URIs' }[words]
    ?? `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

// showStep shows a step's fields, keeping what the owner already entered. A suggested value for a field with
// fixed options is used only if it is one of them.
function showStep(next) {
  const kept = values.value;
  const allowed = (input, value) => !input.options?.length || input.options.includes(value);
  values.value = Object.fromEntries(next.inputs.map((input) => {
    const suggested = defaults.value[input.identifier];
    return [input.identifier, kept[input.identifier] ?? (allowed(input, suggested) ? suggested : undefined) ?? ''];
  }));
  step.value = next;
}

async function openForm() {
  busy.value = true;
  formError.value = '';
  registered.value = null;
  values.value = {};
  try {
    const result = await startRegistration(props.session);
    showStep(result.step);
  } catch (err) {
    notifyError('Could not start the registration', err.message);
  } finally {
    busy.value = false;
  }
}

async function submit() {
  busy.value = true;
  formError.value = '';
  try {
    const result = await submitRegistration(props.session, step.value, values.value);
    if (result.step) {
      // The flow sent the form back, saying what to correct: shown next to the fields.
      showStep(result.step);
      formError.value = result.error;
      return;
    }
    const agent = { ...result.agent, name: values.value.name ?? 'Your assistant' };
    // The secret, when there is one, is shown once and never stored.
    registered.value = { ...agent, setup: registeredMessage(agent) };
    step.value = null;
    refreshAgents();
    showResult();
  } catch (err) {
    notifyError('Registration failed', err.message);
    step.value = null;
  } finally {
    busy.value = false;
  }
}

async function copy(text, what) {
  await navigator.clipboard.writeText(text);
  copied.value = what;
  setTimeout(() => { copied.value = ''; }, 1500);
}

</script>

<template>
  <section v-if="loaded" class="card connect">
    <div class="row">
      <div>
        <p class="eyebrow">Personal agents</p>
        <h2>{{ hasAgents ? 'Connect another assistant' : 'Connect your assistant' }}</h2>
        <p class="muted">Assistants you connect act only for you, and only with the permissions you approve.</p>
      </div>
      <button v-if="hasAgents" class="secondary" :aria-expanded="connectOpen" @click="connectOpen = !connectOpen">
        {{ connectOpen ? 'Hide' : 'Connect an assistant' }}
      </button>
    </div>
    <template v-if="!hasAgents || connectOpen">
      <p>
        Paste this into your AI agent, such as Claude Code. It sets itself up and opens a page for you to approve it.
        <RouterLink to="/for-agents">How it works</RouterLink>
      </p>
      <CopyableMessage :text="tryItMessage" />
      <div class="row manual">
        <p class="muted">Or enter the assistant's details yourself.</p>
        <button class="secondary" :disabled="busy" @click="openForm">Register manually</button>
      </div>
    </template>
  </section>

  <section v-if="step" class="card">
    <h2>{{ signInStep ? 'Confirm it is you' : 'Assistant details' }}</h2>
    <form class="grid" @submit.prevent="submit">
      <label v-for="input in step.inputs" :key="input.identifier" :class="{ wide: !HALF_WIDTH.includes(input.identifier) }">
        {{ label(input.identifier) }}{{ input.required ? ' *' : '' }}
        <select v-if="input.options?.length" v-model="values[input.identifier]" :required="input.required">
          <option v-if="!input.required" value="">Not set</option>
          <option v-for="option in input.options" :key="option" :value="option">{{ option }}</option>
        </select>
        <textarea v-else-if="input.identifier === 'publicKey'" v-model="values[input.identifier]" rows="3"
          placeholder="Optional. A JWKS document" />
        <input v-else v-model="values[input.identifier]" :required="input.required"
          :type="input.type === 'PASSWORD_INPUT' ? 'password' : 'text'" />
      </label>
      <p v-if="signInStep" class="hint wide">Confirm it is you: the registration flow signs you in before it creates the assistant.</p>
      <p v-else class="hint wide">The fields come from the assistant's type. Enter where the assistant sends you back, and its public key, as a JWKS document, if it signs in with a key; without one it gets a client secret. The shop's assistant toolkit uses <code>{{ toolkitUrl }}/callback</code>, and <code>node ~/.goodfind/shop-agent.mjs public-key</code> prints its public key.</p>
      <div class="actions wide">
        <button :disabled="busy">{{ busy ? 'Working…' : signInStep ? 'Continue' : 'Register assistant' }}</button>
        <button type="button" class="secondary" @click="step = null">Cancel</button>
      </div>
    </form>
    <p v-if="formError" class="error">{{ formError }}</p>
  </section>

  <section v-if="registered" ref="resultCard" class="card result">
    <h2>{{ registered.name }} is ready</h2>
    <dl class="details">
      <dt>Client ID</dt>
      <dd><code>{{ registered.clientId }}</code> <button class="link" @click="copy(registered.clientId, 'clientId')">{{ copied === 'clientId' ? 'Copied' : 'Copy' }}</button></dd>
      <template v-if="registered.clientSecret">
        <dt>Client secret</dt>
        <dd>
          <code>{{ registered.clientSecret }}</code>
          <button class="link" @click="copy(registered.clientSecret, 'secret')">{{ copied === 'secret' ? 'Copied' : 'Copy' }}</button>
          <p class="warning">Shown only now. Save it if you need it; it cannot be shown again.</p>
        </dd>
      </template>
      <template v-else>
        <dt>Authentication</dt>
        <dd>private_key_jwt with the public key you registered. No secret.</dd>
      </template>
    </dl>

    <template v-if="!registered.clientSecret">
      <h3>Connect your assistant</h3>
      <ol class="steps">
        <li>Copy this message. It points your assistant to the shop's guide, with its client ID.</li>
        <li>Paste it into your AI agent, such as Claude Code, and press Enter.</li>
        <li>When a browser tab opens, sign in and approve the permissions you want the assistant to have.</li>
      </ol>
      <CopyableMessage :text="registered.setup" />
    </template>
    <p v-else class="hint">The shop's assistant toolkit signs in with a key, so it cannot use an assistant with a client secret. Give the client ID and client secret to your own assistant.</p>
  </section>

  <section class="card assistants">
    <PersonalAgentDetails
      v-if="selectedId"
      :agent-id="selectedId"
      :preferences="preferences"
      editable
      deletable
      suspendable
      @deleted="selectedId = null"
    >
      <template #actions>
        <button class="secondary" @click="selectedId = null">Back to your assistants</button>
      </template>
    </PersonalAgentDetails>
    <PersonalAgentList
      v-else
      title="Your assistants"
      :preferences="preferences"
      description="Choose an assistant to see it, edit it or delete it. Suspend to stop it at once."
      suspendable
      :limit="10"
      @select="(agent) => (selectedId = agent.id)"
    >
      <template #actions>
        <button class="secondary" :disabled="reload.isLoading.value" @click="refreshAgents">Refresh</button>
      </template>
    </PersonalAgentList>
  </section>
</template>
