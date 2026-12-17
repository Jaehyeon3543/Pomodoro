<script setup>
import { paths } from '../assets/icons.js';
defineProps({ name: { type: String, required: true }, size: { type: Number, default: 20 } });
</script>
<template>
  <svg aria-hidden="true" :width="size" :height="size" viewBox="0 0 24 24" :fill="name === 'play' ? 'currentColor' : 'none'" stroke="currentColor" :stroke-width="name === 'more' ? 3.1 : 1.65" stroke-linecap="round" stroke-linejoin="round"><path :d="paths[name] || paths.info" /></svg>
</template>
