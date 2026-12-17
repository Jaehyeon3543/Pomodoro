<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import AppIcon from './AppIcon.vue';
defineProps({ title: String, busy: Boolean });
const emit = defineEmits(['close']);
const dialog = ref(null);
let previousFocus;
onMounted(() => { previousFocus = document.activeElement; dialog.value.showModal(); });
onBeforeUnmount(() => { dialog.value?.close(); previousFocus?.focus?.(); });
</script>
<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="dialog-title" @cancel.prevent="!busy && emit('close')">
    <div class="section-heading"><h2 id="dialog-title">{{ title }}</h2><button class="icon-button" aria-label="닫기" :disabled="busy" @click="emit('close')"><AppIcon name="close" /></button></div>
    <slot />
  </dialog>
</template>
