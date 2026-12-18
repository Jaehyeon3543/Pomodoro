<script setup>
import { computed } from 'vue';
import AppIcon from './AppIcon.vue';
import AppButton from './AppButton.vue';
import { secondsUntil,clockText } from '../services/timer-format.js';
import { formatClock } from '../services/api.js';
const props=defineProps({rest:Object,now:Number,busy:Boolean,full:Boolean});
defineEmits(['stop','continue','expand']);
const seconds=computed(()=>secondsUntil(props.rest.endsAt,props.now));
</script>
<template><section :class="['panel timer-panel break-timer',{'timer-full':full}]" aria-label="휴식 타이머">
  <div class="section-heading"><h2><AppIcon name="timer" /> 휴식 타이머</h2><div class="row"><span class="badge">{{ seconds ? '휴식 중' : '휴식 완료' }}</span><button v-if="!full" class="icon-button" aria-label="타이머 크게 보기" @click="$emit('expand')"><AppIcon name="expand" :size="17" /></button></div></div>
  <div class="dial break-dial"><svg viewBox="0 0 260 260" class="dial-svg" aria-hidden="true"><circle cx="130" cy="130" r="114" fill="#faf7ee" stroke="#eee8d8" stroke-width="6" /><circle cx="130" cy="130" r="114" fill="none" stroke="#b69a63" stroke-width="6" pathLength="100" :stroke-dasharray="`${seconds/rest.durationSeconds*100} 100`" transform="rotate(-90 130 130)" /></svg><div class="dial-content"><p class="dial-goal truncate">{{ rest.goalTitle }}</p><div class="time" role="timer">{{ clockText(seconds) }}</div><p class="muted">{{ seconds ? '잠시 쉬어가세요' : '다음 집중을 선택해 주세요' }}</p></div></div>
  <p class="timer-caption muted">{{ Math.round(rest.durationSeconds/60) }}분 휴식 · {{ formatClock(rest.endsAt) }} 종료 · 완료 횟수에는 포함되지 않습니다.</p>
  <div class="timer-actions"><AppButton v-if="!seconds" class="wide" :disabled="busy" @click="$emit('continue')">다음 집중 시작</AppButton><AppButton variant="secondary" class="wide" :disabled="busy" @click="$emit('stop')">{{ seconds ? '휴식 종료' : '아니요, 마치기' }}</AppButton></div>
</section></template>
