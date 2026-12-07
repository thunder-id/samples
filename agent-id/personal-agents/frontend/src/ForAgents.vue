<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { onMounted, ref } from 'vue';
import CopyableMessage from './components/CopyableMessage.vue';
import Icon from './components/Icon.vue';
import { guideUrl, tryItMessage } from './guide.js';

// The shop's guide for personal agents, served by the shop at /agent.txt. Agents read the plain text there. This
// page shows it to people, with what to tell their agent. Nobody needs to sign in to the portal first.
const guide = ref('');
const error = ref('');

onMounted(async () => {
  try {
    const res = await fetch('/agent.txt');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    guide.value = await res.text();
  } catch (err) {
    error.value = `The guide could not be loaded from the shop API (${err.message}).`;
  }
});
</script>

<template>
  <main>
    <section class="page-header">
      <p class="eyebrow">For personal agents</p>
      <h1>Let your AI agent shop for you</h1>
      <p class="page-description">Your AI agent, such as Claude Code, can shop for you. Give it this message to connect it to your account.</p>
    </section>

    <div class="split even">
      <section class="card">
        <h2 class="card-title"><span class="title-icon"><Icon name="sparkles" /></span>Tell your agent</h2>
        <p>Copy paste following message into your AI agent.</p>
        <CopyableMessage :text="tryItMessage" />
        <p class="hint">Use an agent that can run commands on your computer, such as Claude Code: it downloads the shop's assistant toolkit and runs it with Node.js.</p>
      </section>

      <section class="card">
        <h2 class="card-title"><span class="title-icon"><Icon name="list" /></span>What happens next</h2>
        <ol class="steps">
          <li>Your agent reads the shop's guide and registers itself as your assistant.</li>
          <li>It opens a link for you to sign in and approve it, and asks for the client ID that page shows.</li>
          <li>It shops for you. Suspend or delete it any time, from the Assistants page.</li>
        </ol>
      </section>
    </div>

    <section class="card">
      <h2 class="card-title"><span class="title-icon"><Icon name="book" /></span>The guide</h2>
      <p class="hint">What your agent reads at <code>{{ guideUrl }}</code>.</p>
      <p v-if="error" class="error">{{ error }}</p>
      <pre v-else class="prompt guide">{{ guide || 'Loading…' }}</pre>
    </section>
  </main>
</template>
