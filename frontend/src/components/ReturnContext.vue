<script setup>
import AppIcon from './AppIcon.vue';
import GoalTile from './GoalTile.vue';
import EmptyState from './EmptyState.vue';
import { formatTime } from '../services/api.js';
defineProps({ goal: Object, context: Object });
defineEmits(['history', 'note']);
</script>
<template><section class="panel context-panel">
  <h2><AppIcon name="history" /> 지난 학습 이어가기</h2>
  <template v-if="context?.latestCompletedSession && goal">
    <div class="row context-goal"><GoalTile :id="goal.id" /><div class="min-width"><strong class="truncate">{{ goal.title }}</strong><p class="muted">{{ formatTime(context.latestCompletedSession.completedAt) }}</p></div></div>
    <div class="note-box"><strong><AppIcon name="note" :size="16" /> 다음에 할 일</strong><p class="wrap">{{ context.latestCompletedSession.note?.content || '작성된 메모 없음' }}</p></div>
    <button v-if="goal.status === 'ACTIVE'" class="text-button" @click="$emit('note', context.latestCompletedSession)"><AppIcon name="edit" :size="16" />메모 {{ context.latestCompletedSession.note ? '수정' : '작성' }}</button>
    <button class="text-button wide spread" @click="$emit('history', goal)">이전 학습 기록 보기 <AppIcon name="arrow" :size="17" /></button>
  </template>
  <EmptyState v-else-if="goal" title="이 목표는 아직 완료한 집중이 없어요" :copy="`'${goal.title}'에서 첫 집중을 완료하면 여기에 다음에 할 일이 보여요.`" />
  <EmptyState v-else title="아직 완료한 학습이 없어요" copy="학습 목표를 추가하고 첫 집중을 완료하면 여기에 다음에 할 일이 보여요." />
</section></template>
