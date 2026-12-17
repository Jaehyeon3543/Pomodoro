<script setup>
import GoalTile from './GoalTile.vue';
import AppIcon from './AppIcon.vue';
import AppButton from './AppButton.vue';
import { formatTime } from '../services/api.js';
defineProps({ goal: Object, context: Object, selected: Boolean, locked: Boolean, compact: Boolean });
defineEmits(['select', 'manage', 'history']);
</script>
<template>
  <article v-if="!compact" class="panel goal-card">
    <div class="row"><GoalTile :id="goal.id" /><div class="grow min-width"><h2 class="wrap">{{ goal.title }}</h2><span class="badge">{{ goal.status === 'ARCHIVED' ? '보관됨' : '활성' }}</span></div><button class="icon-button" :aria-label="`${goal.title} 관리`" @click="$emit('manage', goal)"><AppIcon name="more" /></button></div>
    <div class="goal-context"><strong>최근 학습</strong><p class="muted">{{ formatTime(context?.latestCompletedSession?.completedAt) }}</p><p v-if="context?.latestCompletedSession" class="wrap">{{ context.latestCompletedSession.note?.content || '작성된 메모 없음' }}</p></div>
    <div class="row spread wrap-row"><button class="text-button" @click="$emit('history', goal)">학습 기록 보기</button><AppButton variant="secondary" :disabled="locked" @click="goal.status === 'ARCHIVED' ? $emit('manage', goal) : $emit('select', goal)">{{ goal.status === 'ARCHIVED' ? '다시 활성화' : selected ? '집중 화면 보기' : '목표 선택' }}</AppButton></div>
  </article>
  <div v-else :class="['compact-goal', { selected }]">
    <button class="goal-select" :disabled="locked" :aria-pressed="selected" @click="$emit('select', goal)"><GoalTile :id="goal.id" /><span class="min-width"><strong class="truncate">{{ goal.title }}</strong><small>{{ selected ? '선택한 목표' : context?.latestCompletedSession ? '이전 학습 이어가기' : '아직 기록 없음' }}</small></span></button>
    <button class="icon-button" :aria-label="`${goal.title} 관리`" @click="$emit('manage', goal)"><AppIcon name="more" :size="18" /></button>
  </div>
</template>
