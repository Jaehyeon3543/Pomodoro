<script setup>
import AppIcon from './AppIcon.vue';
defineProps({ id: Number });
const icons = ['code', 'globe', 'book'];
</script>
<template><span :class="['tile', `tile-${(id || 1) % 3}`]"><AppIcon :name="icons[(id || 1) % 3]" :size="19" /></span></template>
