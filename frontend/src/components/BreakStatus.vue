<script setup>
import AppIcon from './AppIcon.vue';
import { secondsUntil,clockText } from '../services/timer-format.js';
defineProps({rest:Object,now:Number});
defineEmits(['open']);
</script>
<template><button class="break-status" type="button" @click="$emit('open')"><AppIcon name="timer" :size="18" /><span>{{ secondsUntil(rest.endsAt,now) ? `휴식 중 · ${clockText(secondsUntil(rest.endsAt,now))}` : '휴식이 끝났어요. 다음 집중을 선택해 주세요.' }}</span><AppIcon name="arrow" :size="16" /></button></template>
