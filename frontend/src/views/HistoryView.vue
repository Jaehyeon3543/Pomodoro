<script setup>
import { ref, watch } from 'vue';
import { api, formatTime } from '../services/api.js';
import AppIcon from '../components/AppIcon.vue';
import AppButton from '../components/AppButton.vue';
import GoalTile from '../components/GoalTile.vue';
import EmptyState from '../components/EmptyState.vue';
const props = defineProps({ goals: Array, contexts: Object, goalId: [Number, String], revision: Number, busy: Boolean });
const emit = defineEmits(['filter', 'note', 'error']);
const items = ref([]), loading = ref(false), error = ref(''), limit = ref(20);
let requestNumber = 0;
const names = { IN_PROGRESS: '진행 중', COMPLETED: '완료', CANCELLED: '취소', EXPIRED: '만료' };
// Non-completed cards explain why they do not count, instead of staying blank.
const reasons = {
  IN_PROGRESS: '지금 진행 중인 집중이에요. 25분이 지나면 완료할 수 있어요.',
  CANCELLED: '중간에 취소한 집중이에요. 누적 집중 횟수에는 포함되지 않아요.',
  EXPIRED: '시작 후 55분 안에 완료를 누르지 않아 만료됐어요. 누적 집중 횟수에는 포함되지 않아요.',
};
function goalOf(id) { return props.goals.find(g => g.id === id); }
async function load() {
  const ticket = ++requestNumber; loading.value = true; error.value = '';
  try {
    const query = new URLSearchParams({ limit: String(limit.value) });
    if (props.goalId) query.set('goalId', props.goalId);
    const sessions = await api('/focus-sessions?' + query);
    const records = await Promise.all(sessions.map(async s => ({ ...s, note: s.status === 'COMPLETED' ? (await api(`/focus-sessions/${s.id}/note`)).note : null })));
    if (ticket === requestNumber) items.value = records;
  } catch(e) { if (ticket === requestNumber) { error.value = e.message; if (e.status === 401) emit('error', e); } }
  finally { if (ticket === requestNumber) loading.value = false; }
}
watch(() => [props.goalId, props.revision], () => { limit.value = 20; load(); }, { immediate: true });
function more() { limit.value = Math.min(limit.value + 100, 1000); load(); }
</script>
<template>
  <div class="page-heading"><p class="eyebrow"><AppIcon name="history" :size="18" /> 나의 학습 공간</p><h1>학습 기록</h1><p class="muted">지난 집중을 돌아보고, 남겨둔 메모에서 다시 시작해요.</p></div>
  <div class="panel history-filter row spread wrap-row"><p class="muted">최근 {{ items.length }}개 기록 · KST</p><label class="row">학습 목표<select :value="goalId" @change="$emit('filter', $event.target.value ? Number($event.target.value) : '')"><option value="">모든 목표</option><option v-for="g in goals" :key="g.id" :value="g.id">{{ g.title }}{{ g.status === 'ARCHIVED' ? ' (보관됨)' : '' }}</option></select></label></div>
  <p v-if="error" role="alert" class="alert">{{ error }} <button class="text-button" @click="load">다시 조회</button></p>
  <p v-if="loading" class="muted" role="status">학습 기록을 불러오는 중…</p>
  <div v-else-if="items.length" class="history-grid">
    <article v-for="s in items" :key="s.id" class="panel history-card">
      <div class="row"><GoalTile :id="s.goalId" /><div class="grow min-width"><h2 class="wrap">{{ goalOf(s.goalId)?.title }}</h2><p class="muted">{{ s.status === 'COMPLETED' ? formatTime(s.endedAt) : `${formatTime(s.startedAt)} 시작` }}</p></div><span class="badge">{{ names[s.status] }}</span></div>
      <p v-if="reasons[s.status]" class="muted status-reason">{{ reasons[s.status] }}</p>
      <div v-if="s.status === 'COMPLETED'" class="note-box"><strong>다음에 할 일</strong><p class="wrap">{{ s.note?.content || '작성된 메모 없음' }}</p></div>
      <button v-if="s.status === 'COMPLETED' && contexts[s.goalId]?.latestCompletedSession?.id === s.id && goalOf(s.goalId)?.status === 'ACTIVE'" class="text-button" :disabled="busy" @click="$emit('note', { id: s.id, completedAt: s.endedAt, note: s.note })"><AppIcon name="edit" :size="16" />메모 {{ s.note ? '수정' : '작성' }}</button>
      <p v-else-if="s.status === 'COMPLETED'" class="muted read-only">이전 기록 또는 보관 목표 · 읽기 전용</p>
    </article>
  </div>
  <section v-else class="panel"><EmptyState title="아직 학습 기록이 없어요" copy="목표를 만들고 25분 집중부터 시작해 보세요." /></section>
  <div v-if="items.length === limit && limit < 1000" class="load-more"><AppButton variant="secondary" :disabled="loading" @click="more">이전 기록 더 보기</AppButton></div>
  <p v-if="items.length === 1000" class="muted">최근 1000개의 세션을 표시합니다. 목표를 선택하면 해당 목표 기록을 더 쉽게 확인할 수 있습니다.</p>
</template>
