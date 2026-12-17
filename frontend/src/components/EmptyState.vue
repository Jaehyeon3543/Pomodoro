<script setup>
import AppIcon from './AppIcon.vue';
defineProps({ icon: { type: String, default: 'history' }, title: String, copy: String });
</script>
<template><div class="empty"><span class="tile"><AppIcon :name="icon" /></span><p><strong>{{ title }}</strong></p><p class="muted">{{ copy }}</p><slot /></div></template>
