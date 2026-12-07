<!-- Copyright 2026 The ThunderID Authors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup>
import { onMounted } from 'vue';
import { useAssistantNames } from '../assistants.js';
import { money } from '../shop.js';
import Icon from './Icon.vue';
import LoadError from './LoadError.vue';

const props = defineProps({
  shop: { type: Object, required: true },
});

const { state } = props.shop;
const assistantName = useAssistantNames();
const when = (iso) => new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

onMounted(() => props.shop.loadOrders());
</script>

<template>
  <section class="card">
    <div class="row">
      <h2 class="card-title"><span class="title-icon"><Icon name="package" /></span>Your orders</h2>
      <button class="secondary small" @click="shop.loadOrders()"><Icon name="refresh" :size="15" />Refresh</button>
    </div>
    <LoadError v-if="state.errors.orders" :message="state.errors.orders" @retry="shop.loadOrders()" />
    <p v-if="!state.orders && !state.errors.orders" class="muted">Loading…</p>
    <p v-else-if="state.orders && !state.orders.length" class="muted">You have no orders yet.</p>
    <ol v-else-if="state.orders" class="orders">
      <li v-for="order in state.orders" :key="order.id" class="order">
        <div class="order-head">
          <div class="order-id">
            <strong>Order {{ order.id }}</strong>
            <span class="hint">Placed {{ when(order.placedAt) }}, paid with {{ order.paidWith }}</span>
          </div>
          <span v-if="order.viaAgent" class="pill agent"><Icon name="bot" :size="13" />Placed by {{ assistantName(order.viaAgent) }}</span>
          <span v-else class="pill">Placed by you</span>
          <span :class="['badge', order.status === 'Delivered' ? 'active' : 'placed']">{{ order.status }}</span>
          <strong class="order-total">{{ money(order.total, order.currency) }}</strong>
        </div>
        <ul class="order-items">
          <li v-for="item in order.items" :key="item.productId">
            <span>{{ item.quantity }} × {{ item.name }}</span>
            <span>{{ money(item.price * item.quantity, order.currency) }}</span>
          </li>
        </ul>
      </li>
    </ol>
  </section>
</template>
