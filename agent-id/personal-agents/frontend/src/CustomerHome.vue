<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { SignInButton } from '@thunderid/vue';
import { useSession } from './session.js';
import AccountSection from './components/AccountSection.vue';
import AgentsSection from './components/AgentsSection.vue';
import CartSection from './components/CartSection.vue';
import CopyableMessage from './components/CopyableMessage.vue';
import Icon from './components/Icon.vue';
import OrdersSection from './components/OrdersSection.vue';
import ProductArt from './components/ProductArt.vue';
import ShopSection from './components/ShopSection.vue';
import { tryItMessage } from './guide.js';
import { createShop } from './shop.js';

const { isSignedIn, isLoading, session, user } = useSession();

// The catalog, cart and orders the Shop, Cart and Orders tabs share, once the customer is signed in.
const shop = computed(() => (session.value ? createShop(session.value) : null));

const tab = ref('shop');

const tabs = computed(() => [
  { id: 'shop', label: 'Shop', icon: 'shop' },
  { id: 'cart', label: 'Cart', icon: 'cart', count: shop.value?.state.cart?.itemCount },
  { id: 'orders', label: 'Orders', icon: 'package' },
  { id: 'account', label: 'My Account', icon: 'user' },
  { id: 'agents', label: 'Assistants', icon: 'bot' },
]);

const greeting = computed(() => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
});

// What the signed-out page says the shop offers.
const features = [
  { icon: 'shop', title: 'Everyday shopping', text: 'Browse the catalog, fill your cart and follow every order.' },
  { icon: 'bot', title: 'Personal assistants', text: 'Connect an AI agent that shops only for you, with only the permissions you approve.' },
  { icon: 'shield', title: 'You stay in control', text: 'Let it fill your cart and keep checkout for yourself, or suspend it at any time. What it adds and orders is marked.' },
];

const howItWorks = ref(null);
const showHowItWorks = () => howItWorks.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
</script>

<template>
  <main :class="{ landing: !isLoading && !isSignedIn }">
    <p v-if="isLoading" class="muted">Loading…</p>

    <template v-else-if="!isSignedIn">
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow">Personal shopping</p>
          <h1>Let your AI assistant shop for you, on your terms.</h1>
          <p class="hero-text">Sign in with ThunderID to fill your cart, follow your orders, and connect assistants that shop only for you, with only the permissions you approve.</p>
          <div class="hero-actions">
            <SignInButton as-child v-slot="{ signIn }">
              <button class="large cta" @click="signIn">Sign in to your account <Icon name="arrowRight" :size="18" /></button>
            </SignInButton>
            <a href="#how-it-works" class="hero-link" @click.prevent="showHowItWorks">How personal agents connect <Icon name="arrowRight" :size="16" /></a>
          </div>
        </div>

        <div class="hero-board" aria-hidden="true">
          <div class="board-header">
            <span>Your cart</span>
            <strong><Icon name="sparkles" :size="14" />Filled by your assistant</strong>
          </div>
          <div class="mini-total">
            <span>Cart total, 3 items</span>
            <strong>$105.00</strong>
          </div>
          <div class="mini-list">
            <div>
              <ProductArt category="Kitchen" product="coffee-beans" small />
              <p>House blend coffee beans<small>Added by your assistant</small></p>
              <em>$36.00</em>
            </div>
            <div>
              <ProductArt category="Outdoors" product="daypack" small />
              <p>Hiking daypack, 20 L<small>Added by your assistant</small></p>
              <em>$69.00</em>
            </div>
            <div>
              <span class="tx-icon"><Icon name="package" :size="16" /></span>
              <p>Order SO-1001<small>Delivered</small></p>
              <em>$68.00</em>
            </div>
          </div>
          <p class="board-foot"><Icon name="shield" :size="16" />Your assistant fills the cart. You choose who checks out.</p>
        </div>
      </section>

      <section class="features">
        <div v-for="feature in features" :key="feature.title" class="feature">
          <span class="title-icon"><Icon :name="feature.icon" /></span>
          <h2>{{ feature.title }}</h2>
          <p class="muted">{{ feature.text }}</p>
        </div>
      </section>

      <section id="how-it-works" ref="howItWorks" class="how">
        <div class="section-head">
          <p class="eyebrow">How it works</p>
          <h2>Connect your assistant in three steps</h2>
          <p class="muted">No setup in the portal first. Your agent does the work, and you approve it.</p>
          <RouterLink to="/for-agents" class="hero-link">Read the guide for personal agents <Icon name="arrowRight" :size="16" /></RouterLink>
        </div>

        <ol class="how-steps">
          <li class="how-step">
            <span class="step-number">1</span>
            <h3>Paste this into your agent</h3>
            <p class="muted">Use an AI agent that can run commands, such as Claude Code.</p>
            <div class="how-preview">
              <CopyableMessage :text="tryItMessage" />
            </div>
          </li>
          <li class="how-step">
            <span class="step-number">2</span>
            <h3>Sign in and approve it</h3>
            <p class="muted">Your agent opens a page where you sign in and choose what it can do.</p>
            <div class="how-preview" aria-hidden="true">
              <p class="preview-title"><span class="tx-icon"><Icon name="bot" :size="16" /></span>Your assistant wants to</p>
              <ul class="preview-checks">
                <li><span><Icon name="check" :size="14" /></span>View and change your cart</li>
                <li><span><Icon name="check" :size="14" /></span>View your orders</li>
                <li><span><Icon name="check" :size="14" /></span>Place orders for you</li>
              </ul>
              <span class="preview-button">Approve</span>
            </div>
          </li>
          <li class="how-step">
            <span class="step-number">3</span>
            <h3>It shops for you</h3>
            <p class="muted">What it adds and orders is marked. Suspend it any time.</p>
            <div class="how-preview mini-list" aria-hidden="true">
              <div>
                <span class="tx-icon"><Icon name="bot" :size="16" /></span>
                <p>Your assistant<small>Connected today</small></p>
                <span class="badge active">Active</span>
              </div>
              <div>
                <span class="tx-icon"><Icon name="package" :size="16" /></span>
                <p>Order SO-1002<small>Placed by your assistant</small></p>
                <em>$105.00</em>
              </div>
            </div>
          </li>
        </ol>
      </section>

      <section class="cta-band">
        <div>
          <h2>Ready to let your assistant shop for you?</h2>
          <p>Sign in to see your cart, your orders and your assistants, or start in your agent and it brings you here.</p>
        </div>
        <SignInButton as-child v-slot="{ signIn }">
          <button class="accent large" @click="signIn">Sign in <Icon name="arrowRight" :size="18" /></button>
        </SignInButton>
      </section>
    </template>

    <p v-else-if="!user" class="muted">Loading…</p>

    <template v-else>
      <section class="page-header">
        <p class="eyebrow">{{ greeting }}</p>
        <h1>Welcome back, {{ user.givenName ?? user.username }}</h1>
        <p class="page-description">Find something you like, check out, and choose what your assistants can do for you.</p>
      </section>

      <nav class="tabs">
        <button
          v-for="t in tabs"
          :key="t.id"
          :class="['tab', { active: tab === t.id }]"
          :aria-current="tab === t.id ? 'page' : undefined"
          @click="tab = t.id"
        ><Icon :name="t.icon" :size="16" />{{ t.label }}<span v-if="t.count" class="count-chip">{{ t.count }}</span></button>
      </nav>

      <ShopSection v-if="tab === 'shop'" :shop="shop" @open-cart="tab = 'cart'" />
      <CartSection v-else-if="tab === 'cart'" :shop="shop" :user="user" @browse="tab = 'shop'" @ordered="tab = 'orders'" />
      <OrdersSection v-else-if="tab === 'orders'" :shop="shop" />
      <AccountSection v-else-if="tab === 'account'" :user="user" />
      <AgentsSection v-else :session="session" />
    </template>
  </main>
</template>
