<script setup>
import AppButton from './AppButton.vue';
defineProps({enabled:Boolean,volume:Number,disabled:Boolean});
defineEmits(['update:enabled','update:volume','preview']);
</script>
<template><fieldset class="alarm-settings"><legend>타이머 종료 알람</legend>
  <label class="alarm-switch"><input type="checkbox" :checked="enabled" :disabled="disabled" @change="$emit('update:enabled',$event.target.checked)" />알람 켜기 <span class="muted">{{ enabled ? 'ON' : 'OFF' }}</span></label>
  <label>소리 크기 · {{ volume }}%<input type="range" min="0" max="100" step="1" :value="volume" :disabled="disabled || !enabled" @input="$emit('update:volume',Number($event.target.value))" /></label>
  <AppButton variant="secondary" :disabled="disabled || !enabled || volume === 0" @click="$emit('preview')">소리 미리 듣기</AppButton>
  <p class="muted">OFF면 집중·휴식 종료 소리와 브라우저 알림을 끕니다. 음량 0%는 소리만 끕니다. 브라우저 알림은 별도 권한이 필요하며 HTTP에서는 제한될 수 있어요.</p>
</fieldset></template>
