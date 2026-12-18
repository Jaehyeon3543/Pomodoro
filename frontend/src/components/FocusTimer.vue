<script setup>
import { computed } from 'vue';
import AppIcon from './AppIcon.vue';
import AppButton from './AppButton.vue';
import { formatClock } from '../services/api.js';
const props = defineProps({ goal: Object, session: Object, now: Number, busy: Boolean, full: Boolean, focusMinutes: { type: Number, default: 25 } });
defineEmits(['start', 'cancel', 'complete', 'expand']);
const seconds = computed(() => props.session ? Math.max(0, Math.ceil((Date.parse(props.session.completionOpensAt) - props.now) / 1000)) : props.focusMinutes * 60);
const stage = computed(() => !props.session ? 'idle' : props.now >= Date.parse(props.session.expiresAt) ? 'expired' : seconds.value > 0 ? 'running' : 'ready');
const duration = computed(() => props.session?.focusDurationSeconds || props.focusMinutes * 60);
const labels = { idle: '시작 전', running: '집중 중', ready: '완료 대기', expired: '만료 확인 중' };
const display = computed(() => `${String(Math.floor(seconds.value / 60)).padStart(2, '0')}:${String(seconds.value % 60).padStart(2, '0')}`);
</script>
<template>
  <section :class="['panel timer-panel', { 'timer-full': full }]" aria-label="집중 타이머">
    <div class="section-heading"><h2><AppIcon name="timer" /> 집중 타이머</h2><div class="row"><span class="badge"><i />{{ labels[stage] }}</span><button v-if="!full" class="icon-button" aria-label="타이머 크게 보기" @click="$emit('expand')"><AppIcon name="expand" :size="17" /></button></div></div>
    <div class="dial">
      <svg aria-hidden="true" viewBox="0 0 260 260" class="dial-svg">
        <circle cx="130" cy="130" r="124" fill="var(--dial)" stroke="#e8f0e7" />
        <line v-for="i in 60" :key="i" x1="130" x2="130" y1="17" :y2="(i - 1) % 5 === 0 ? 24 : 21" :stroke="(i - 1) % 5 === 0 ? '#8fab98' : '#b8ccbd'" :stroke-width="(i - 1) % 5 === 0 ? 1.6 : 1" stroke-linecap="round" :transform="`rotate(${(i - 1) * 6} 130 130)`" />
        <circle cx="130" cy="130" r="97" fill="#fbfdfa" stroke="#e0ece1" stroke-width="6" />
        <circle v-if="seconds > 0" cx="130" cy="130" r="97" fill="none" stroke="#73a389" stroke-width="6" stroke-linecap="round" pathLength="100" :stroke-dasharray="`${seconds / duration * 100} 100`" transform="rotate(-90 130 130)" />
        <circle v-if="stage === 'idle'" cx="130" cy="33" r="4.5" fill="#3f745a" stroke="#fbfdfa" stroke-width="1.5" />
      </svg>
      <div class="dial-content"><p class="dial-goal truncate" :title="goal?.title">{{ goal?.title || '목표 미선택' }}</p><div class="time" role="timer">{{ display }}</div><p class="muted">{{ stage === 'ready' ? '집중 시간 경과' : stage === 'running' ? '남은 집중 시간' : `${Math.round(duration / 60)}분 집중 세션` }}</p></div>
    </div>
    <div class="timer-actions">
      <AppButton v-if="stage === 'idle'" class="wide" :disabled="busy || !goal || goal.status !== 'ACTIVE'" @click="$emit('start')"><AppIcon name="play" :size="17" />집중 시작</AppButton>
      <AppButton v-else-if="stage === 'running'" variant="secondary" class="wide" :disabled="busy" @click="$emit('cancel')"><AppIcon name="close" :size="17" />집중 취소</AppButton>
      <template v-else-if="stage === 'ready'"><AppButton class="wide" :disabled="busy" @click="$emit('complete')"><AppIcon name="check" :size="18" />집중 완료</AppButton><button class="text-button muted wide" :disabled="busy" @click="$emit('cancel')">집중 취소</button></template>
      <AppButton v-else class="wide" disabled>서버 상태 확인 중…</AppButton>
    </div>
    <p class="timer-caption muted" aria-live="polite">{{ stage === 'idle' ? goal ? '한 번에 하나의 목표에만 집중해요.' : '집중할 학습 목표를 먼저 추가해 주세요.' : stage === 'running' ? `${formatClock(session.completionOpensAt)}부터 완료할 수 있어요. 그때 소리와 브라우저 알림(허용 시)으로 알려 드려요.` : stage === 'ready' ? `집중 시간이 지났어요. ${formatClock(session.expiresAt)}까지 완료를 눌러야 기록돼요.` : '완료 기한이 지나면 완료 횟수에 포함되지 않아요.' }}</p>
  </section>
</template>
